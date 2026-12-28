// ==============================================================================
// PLAIN-ENGLISH GUIDE
//
// WHAT THIS FILE IS: the app's text buttons with READABLE text.
// The pastel accent is pretty as a background but too pale as text on white
// (contrast about 2 : 1; the recommended minimum is 4.5 : 1). These versions use
// accentText(), a darker shade of the same palette color (at least 4.6 : 1).
// They are used exactly like Android's own TextButton and OutlinedButton.
// ==============================================================================
package com.gymnam.app.ui.common

import androidx.compose.foundation.layout.RowScope
import androidx.compose.material3.ButtonDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Shape
import com.gymnam.app.ui.theme.accentText

@Composable
fun TextButton(onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, content: @Composable RowScope.() -> Unit) =
    androidx.compose.material3.TextButton(
        onClick = onClick, modifier = modifier, enabled = enabled,
        colors = ButtonDefaults.textButtonColors(contentColor = accentText()), content = content
    )

@Composable
fun OutlinedButton(
    onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true,
    shape: Shape = ButtonDefaults.outlinedShape, content: @Composable RowScope.() -> Unit
) = androidx.compose.material3.OutlinedButton(
    onClick = onClick, modifier = modifier, enabled = enabled, shape = shape,
    colors = ButtonDefaults.outlinedButtonColors(contentColor = accentText()), content = content
)
