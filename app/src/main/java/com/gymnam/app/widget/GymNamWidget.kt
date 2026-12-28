// ==============================================================================
// PLAIN-ENGLISH GUIDE
//
// WHAT THIS FILE IS: the home-screen widget: calories left, a progress bar,
// protein/carbs/fat, water, and (only if you allowed it in Settings) your weight.
// Tapping it opens the app. Widgets use "Glance", a limited version of Compose
// made for home screens. It's refreshed by GymNamApp.kt whenever you log something.
// ==============================================================================
package com.gymnam.app.widget

import kotlinx.coroutines.flow.combine
import com.gymnam.app.ui.theme.Palette
import com.gymnam.app.data.manualKcal
import com.gymnam.app.data.hcKcal
import com.gymnam.app.data.currentGoal
import androidx.glance.semantics.semantics
import androidx.glance.semantics.contentDescription
import androidx.glance.layout.size
import androidx.glance.layout.Box
import androidx.compose.runtime.getValue
import androidx.compose.runtime.collectAsState
import android.content.Intent
import android.content.Context
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.color.ColorProvider as dayNight
import androidx.glance.appwidget.action.actionStartActivity as startIntent
import com.gymnam.app.GymNamApp
import com.gymnam.app.MainActivity
import com.gymnam.app.R
import com.gymnam.app.data.Units
import com.gymnam.app.ui.theme.paletteById
import kotlinx.coroutines.flow.first
import java.time.LocalDate
import kotlin.math.abs
import kotlin.math.roundToInt

// Today's numbers the widget shows.
/** Snapshot of today for the widget. */
private data class WidgetData(
    val left: Int, val goal: Int, val eaten: Int,
    val protein: Int, val carbs: Int, val fat: Int,
    val waterFlOz: Int, val waterGoal: Int,
    val weightLb: Double?, val palette: Palette, val themeMode: String, val metric: Boolean
)

// Calories left = (daily goal + exercise that counts on top) - calories eaten.
// Example: goal 2,240 + 300 exercise - 1,800 eaten = 740 left.
private suspend fun load(context: Context): WidgetData {
    val app = context.applicationContext as GymNamApp
    val today = LocalDate.now().toEpochDay()
    val s = app.settings.settings.first()
    val food = app.db.foodDao().entriesForDayNow(today)
    val t = app.db.trackingDao()
    val ex = t.exerciseNow(today)
    val goal = s.currentGoal(today).budget(ex.manualKcal(), ex.hcKcal())   // see data/DailyGoal.kt
    val eaten = food.sumOf { it.calories }
    return WidgetData(
        left = goal - eaten, goal = goal, eaten = eaten,
        protein = food.sumOf { it.proteinG }.roundToInt(), carbs = food.sumOf { it.carbsG }.roundToInt(),
        fat = food.sumOf { it.fatG }.roundToInt(),
        waterFlOz = t.waterNow(today).roundToInt(), waterGoal = s.waterGoalFlOz,
        // Weight only if you turned it on in Settings (off by default, for privacy).
        weightLb = if (s.widgetShowWeight) t.latestWeightNow()?.lb else null,
        palette = paletteById(s.paletteId), themeMode = s.themeMode,
        metric = s.metric
    )
}

// Draws the widget. If you're over your goal the number turns red and the label
// says "over" instead of "left". The bar = eaten / goal, capped at full.
class GymNamWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val app = context.applicationContext as GymNamApp
        val today = LocalDate.now().toEpochDay()
        val first = load(context)
        // Re-reads the numbers when food, water, exercise, weight or settings change.
        val live = combine(
            app.db.foodDao().entriesForDay(today), app.db.trackingDao().waterForDay(today),
            app.db.trackingDao().exerciseForDay(today), app.db.trackingDao().latestWeight(), app.settings.settings
        ) { _, _, _, _, _ -> load(context) }
        // The + button: opens the app straight on the food picker.
        val add = Intent(context, MainActivity::class.java).setAction(MainActivity.ACTION_ADD)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        provideContent {
            val d by live.collectAsState(first)
            // Light and dark version of each color. "Follow phone" lets Android switch between
            // them; if you chose Light or Dark in Settings, both are the same.
            fun c(light: Color, dark: Color) = when (d.themeMode) {
                "light" -> dayNight(light, light); "dark" -> dayNight(dark, dark); else -> dayNight(light, dark)
            }
            val p = d.palette
            val ink = c(Color(0xFF2B2A33), Color(0xFFECEAE8))
            val soft = c(Color(0xFF6B6973), Color(0xFFA9A6A3))
            val accent = c(p.accentLight, p.accentDark)
            val over = c(Color(0xFFB94A4A), Color(0xFFF08C8C))
            Column(
                GlanceModifier.fillMaxSize().background(c(Color(0xFFFFFBF8), p.cardDark)).cornerRadius(24.dp).padding(14.dp)
                    .clickable(actionStartActivity<MainActivity>()),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(GlanceModifier.defaultWeight()) {
                Text(context.getString(R.string.app_name), style = TextStyle(color = c(p.textLight, p.accentDark), fontSize = 12.sp, fontWeight = FontWeight.Medium))
                Row(verticalAlignment = Alignment.Bottom) {
                    Text(
                        abs(d.left).toString(),
                        style = TextStyle(color = if (d.left < 0) over else ink, fontSize = 30.sp, fontWeight = FontWeight.Bold)
                    )
                    Spacer(GlanceModifier.width(6.dp))
                    Text(
                        context.getString(if (d.left < 0) R.string.kcal_over else R.string.kcal_left),
                        style = TextStyle(color = soft, fontSize = 13.sp), modifier = GlanceModifier.padding(bottom = 5.dp)
                    )
                }
                }
                Box(
                    GlanceModifier.size(44.dp).cornerRadius(22.dp).background(accent)
                        .semantics { contentDescription = context.getString(R.string.add_food) }
                        .clickable(startIntent(add)),
                    contentAlignment = Alignment.Center
                ) { Text("+", style = TextStyle(color = c(Color(0xFF1F1F24), Color(0xFF1F1F24)), fontSize = 24.sp, fontWeight = FontWeight.Medium)) }
                }
                Spacer(GlanceModifier.height(4.dp))
                LinearProgressIndicator(
                    progress = if (d.goal > 0) (d.eaten.toFloat() / d.goal).coerceIn(0f, 1f) else 0f,
                    modifier = GlanceModifier.fillMaxWidth().height(8.dp),
                    color = if (d.left < 0) over else accent,
                    backgroundColor = c(p.accentLight.copy(alpha = 0.25f), p.accentDark.copy(alpha = 0.25f))
                )
                Spacer(GlanceModifier.height(8.dp))
                Text(
                    context.getString(R.string.widget_macros, d.protein, d.carbs, d.fat) + "   💧 ${Units.water(d.waterFlOz.toDouble(), d.metric)} / ${Units.water(d.waterGoal.toDouble(), d.metric)}",
                    style = TextStyle(color = soft, fontSize = 12.sp)
                )
                d.weightLb?.let {
                    Text("⚖️ ${Units.weight(it, d.metric)}", style = TextStyle(color = soft, fontSize = 12.sp))
                }
            }
        }
    }
}

// Android's entry point for the widget (registered in AndroidManifest.xml).
class GymNamWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = GymNamWidget()
}
