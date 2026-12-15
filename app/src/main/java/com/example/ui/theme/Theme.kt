package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val LightColorScheme = lightColorScheme(
    primary = HealthcareBlue,
    onPrimary = Color.White,
    primaryContainer = HealthcareBlueContainer,
    onPrimaryContainer = OnHealthcareBlueContainer,
    secondary = HealthcareTeal,
    onSecondary = Color.White,
    secondaryContainer = HealthcareTealContainer,
    onSecondaryContainer = OnHealthcareTealContainer,
    tertiary = SuccessGreen,
    onTertiary = Color.White,
    background = BackgroundLight,
    onBackground = PrimaryTextLight,
    surface = SurfaceWhite,
    onSurface = PrimaryTextLight,
    surfaceVariant = SurfaceVariantLight,
    onSurfaceVariant = SecondaryTextLight,
    error = EmergencyRed,
    onError = Color.White,
    errorContainer = EmergencyRedContainer,
    onErrorContainer = Color(0xFF7F1D1D),
    outline = OutlineLight
)

private val DarkColorScheme = darkColorScheme(
    primary = HealthcareBlueLight,
    onPrimary = Color(0xFF06254D),
    primaryContainer = HealthcareBlueContainerDark,
    onPrimaryContainer = Color(0xFFDCEBFF),
    secondary = HealthcareTealLight,
    onSecondary = Color(0xFF042F2E),
    secondaryContainer = HealthcareTealContainerDark,
    onSecondaryContainer = Color(0xFFCCFBF1),
    tertiary = Color(0xFF4ADE80),
    onTertiary = Color(0xFF052E16),
    background = BackgroundDark,
    onBackground = PrimaryTextDark,
    surface = SurfaceDark,
    onSurface = PrimaryTextDark,
    surfaceVariant = SurfaceVariantDark,
    onSurfaceVariant = SecondaryTextDark,
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A),
    errorContainer = Color(0xFF7F1D1D),
    onErrorContainer = Color(0xFFFEE2E2),
    outline = OutlineDark
)

val LifeCareShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun LifeCareTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    elderlyMode: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    MaterialTheme(
        colorScheme = colorScheme,
        typography = lifeCareTypography(elderlyMode),
        shapes = LifeCareShapes,
        content = content
    )
}
