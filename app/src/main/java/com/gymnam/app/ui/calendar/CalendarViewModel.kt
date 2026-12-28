// ==============================================================================
// PLAIN-ENGLISH GUIDE
// WHAT THIS FILE IS: the brain of the Calendar page.
//  - month    = the month shown (starts on the current month).
//  - selected = the day you tapped (starts on today).
//  - monthInfo: for every day of the month, calories eaten vs that day's budget
//    (goal + exercise) and the worst mood logged. Used to color the days.
//  - detail:  everything about the selected day: foods by meal, totals, water,
//    exercise and mood check-ins.
// Everything is "live": if you log something, the calendar updates by itself.
// ==============================================================================
package com.gymnam.app.ui.calendar

import com.gymnam.app.data.manualKcal
import com.gymnam.app.data.hcKcal
import com.gymnam.app.data.goalFor
import com.gymnam.app.data.currentGoal
import com.gymnam.app.data.GoalDao
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gymnam.app.data.ExerciseEntry
import com.gymnam.app.data.FoodDao
import com.gymnam.app.data.FoodEntry
import com.gymnam.app.data.Meal
import com.gymnam.app.data.MoodDao
import com.gymnam.app.data.MoodEntry
import com.gymnam.app.data.SettingsStore
import com.gymnam.app.data.TrackingDao
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import java.time.LocalDate
import java.time.YearMonth

/** One day's dot on the calendar. worstMood = lowest mood level that day (1 = sick), or null. */
data class DayInfo(val kcal: Int, val budget: Int, val worstMood: Int?) {
    val logged get() = kcal > 0
    val over get() = logged && kcal > budget
}

/** Everything shown under the calendar for the selected day. */
data class DayDetail(
    val day: LocalDate,
    val byMeal: Map<Meal, List<FoodEntry>> = emptyMap(),
    val kcal: Int = 0, val protein: Double = 0.0, val carbs: Double = 0.0, val fat: Double = 0.0,
    val budget: Int = 0,
    val waterFlOz: Double = 0.0,
    val exercises: List<ExerciseEntry> = emptyList(),
    val moods: List<MoodEntry> = emptyList()
)

@OptIn(ExperimentalCoroutinesApi::class)
class CalendarViewModel(
    private val food: FoodDao,
    private val tracking: TrackingDao,
    private val moodDao: MoodDao,
    private val settings: SettingsStore,
    private val goals: GoalDao
) : ViewModel() {
    val month = MutableStateFlow(YearMonth.now())
    val selected = MutableStateFlow(LocalDate.now())

    // For the month on screen: map of epochDay -> DayInfo.
    val monthInfo: StateFlow<Map<Long, DayInfo>> = month.flatMapLatest { ym ->
        val first = ym.atDay(1).toEpochDay()
        val last = ym.atEndOfMonth().toEpochDay()
        val today = LocalDate.now().toEpochDay()
        combine(food.dayTotals(first), tracking.burnedByDay(first), moodDao.between(first, last), settings.settings, goals.history()) { totals, burned, moods, s, history ->
            val burnedBy = burned.associateBy { it.epochDay }
            val current = s.currentGoal(today)
            val worst = moods.groupBy { it.epochDay }.mapValues { (_, l) -> l.minOf { it.mood } }
            (first..last).associateWith { d ->
                val t = totals.firstOrNull { it.epochDay == d }
                // Each day is compared with the goal you had on that day.
                val b = burnedBy[d]
                DayInfo(t?.kcal?.toInt() ?: 0, goalFor(d, today, current, history).budget(b?.manual ?: 0, b?.hc ?: 0), worst[d])
            }
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyMap())

    val detail: StateFlow<DayDetail> = selected.flatMapLatest { d ->
        val e = d.toEpochDay()
        combine(food.entriesForDay(e), tracking.waterForDay(e), tracking.exerciseForDay(e), moodDao.forDay(e),
            combine(settings.settings, goals.history()) { s, h -> s to h }) { f, w, ex, m, (s, history) ->
            val today = LocalDate.now().toEpochDay()
            DayDetail(
                day = d, byMeal = f.groupBy { it.meal },
                kcal = f.sumOf { it.calories }, protein = f.sumOf { it.proteinG }, carbs = f.sumOf { it.carbsG }, fat = f.sumOf { it.fatG },
                budget = goalFor(e, today, s.currentGoal(today), history).budget(ex.manualKcal(), ex.hcKcal()),
                waterFlOz = w, exercises = ex, moods = m
            )
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), DayDetail(LocalDate.now()))

    /** Move one month back (-1) or forward (+1); never past the current month. */
    fun shiftMonth(by: Long) {
        val next = month.value.plusMonths(by)
        if (next <= YearMonth.now()) month.value = next
    }

    fun select(d: LocalDate) { if (!d.isAfter(LocalDate.now())) selected.value = d }
}
