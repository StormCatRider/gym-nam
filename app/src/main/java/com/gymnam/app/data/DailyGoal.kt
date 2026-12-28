// ==============================================================================
// PLAIN-ENGLISH GUIDE
//
// WHAT THIS FILE IS: the rules for "how much can I eat on THIS day?"
//
// 1) GOAL HISTORY. Each time your goal changes, the app writes down the new goal
//    and the date it started (table "goal_history"). A past day is compared with
//    the goal you had THEN, not with today's goal.
//
// 2) EXERCISE IS COUNTED ONCE.
//    Your goal starts from your daily life WITHOUT workouts, and each workout you
//    log adds on top. Two details keep it from being counted twice:
//     - Old profiles answered the activity question INCLUDING workouts. For those,
//       exercise adds nothing until you review your activity level.
//     - Health Connect counts the WHOLE day's movement, and part of that is already
//       in your goal. Only the extra is added:
//           included = TDEE x 0.9 - BMR
//             TDEE  = calories you burn per day (see Profile.kt)
//             x 0.9 = without the ~10 % the body spends digesting food
//             BMR   = calories burned at complete rest
//           extra = active calories from Health Connect - included  (never below 0)
//     - If a day has both hand-logged workouts and Health Connect, the BIGGER of the
//       two is used, because your watch probably counted the same workout.
//
// EXAMPLE: BMR 1,767, light activity (x 1.375) -> TDEE 2,430.
//   included = 2,430 x 0.9 - 1,767 = 420 kcal.
//   The watch says 700 active kcal -> extra = 280 kcal added to the day.
// ==============================================================================
package com.gymnam.app.data

import androidx.room.Dao
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import kotlinx.coroutines.flow.Flow
import kotlin.math.roundToInt

/**
 * The goal that applies from [epochDay] on, until the next row.
 * includedActive = active kcal already inside the goal; null = the goal already
 * includes workouts, so logged exercise adds nothing.
 */
@Entity(tableName = "goal_history")
data class GoalDay(
    @PrimaryKey val epochDay: Long,
    val calories: Int,
    val proteinG: Int,
    val carbsG: Int,
    val fatG: Int,
    val includedActive: Int? = null
) {
    fun targets() = Targets(calories, proteinG, carbsG, fatG)

    /** Goal + the exercise that really counts on top of it. */
    fun budget(manualKcal: Int, hcKcal: Int): Int = calories + exerciseBonus(manualKcal, hcKcal)

    /** Calories your exercise adds to the day (see the rules at the top of this file). */
    fun exerciseBonus(manualKcal: Int, hcKcal: Int): Int {
        val included = includedActive ?: return 0
        return maxOf(manualKcal, (hcKcal - included).coerceAtLeast(0))
    }
}

/** Active calories already inside the goal: TDEE x 0.9 - BMR. */
fun includedActiveKcal(bmr: Int, tdee: Int): Int = (tdee * 0.9 - bmr).roundToInt().coerceAtLeast(0)

/** Your current goal, taken from Settings, as a GoalDay. */
fun AppSettings.currentGoal(day: Long): GoalDay = GoalDay(
    day, targets.calories, targets.proteinG, targets.carbsG, targets.fatG,
    includedActive = if (!exerciseSeparate) null else profile?.let {
        val r = GoalCalculator.calculate(it)
        includedActiveKcal(r.bmr, r.tdee)
    }
)

/** Which goal applies to a day: today = the current one; a past day = the one you had then. */
fun goalFor(day: Long, today: Long, current: GoalDay, history: List<GoalDay>): GoalDay =
    if (day >= today) current
    else history.filter { it.epochDay <= day }.maxByOrNull { it.epochDay }
        ?: history.minByOrNull { it.epochDay }
        ?: current

/** Exercise of one day, split by where it came from ("hc" = Health Connect). */
data class BurnDay(val epochDay: Long, val manual: Int, val hc: Int)

fun List<ExerciseEntry>.manualKcal() = filter { it.source != "hc" }.sumOf { it.kcal }
fun List<ExerciseEntry>.hcKcal() = filter { it.source == "hc" }.sumOf { it.kcal }

@Dao
interface GoalDao {
    @Query("SELECT * FROM goal_history ORDER BY epochDay") fun history(): Flow<List<GoalDay>>
    @Query("SELECT * FROM goal_history ORDER BY epochDay DESC LIMIT 1") suspend fun latest(): GoalDay?
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun save(g: GoalDay)

    // Backup
    @Query("SELECT * FROM goal_history") suspend fun all(): List<GoalDay>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(l: List<GoalDay>)
    @Query("DELETE FROM goal_history") suspend fun clear()
}
