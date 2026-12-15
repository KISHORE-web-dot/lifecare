package com.example.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Air
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.SelfImprovement
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.core.UiState
import com.example.data.model.MoodLog
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge
import com.example.ui.components.VitalTrendChart
import kotlinx.coroutines.delay

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MentalHealthModuleScreen(
    moodLogsState: UiState<List<MoodLog>>,
    onSaveMoodLog: (MoodLog) -> Unit,
    onBookCounselor: () -> Unit,
    onOpenCrisisHelp: () -> Unit,
    onBack: () -> Unit
) {
    var selectedMood by remember { mutableIntStateOf(4) }
    var sleepHours by remember { mutableFloatStateOf(7.5f) }
    var stressLevel by remember { mutableIntStateOf(3) }
    var journalText by remember { mutableStateOf("") }
    var breathingActive by remember { mutableStateOf(false) }
    var breathingPhase by remember { mutableStateOf("Tap Start for 4-4-4-4 Box Breathing") }
    var breathingCompleted by remember { mutableStateOf(false) }

    LaunchedEffect(breathingActive) {
        if (!breathingActive) return@LaunchedEffect
        val phases = listOf("Inhale slowly (4s)", "Hold gently (4s)", "Exhale calmly (4s)", "Rest (4s)")
        repeat(2) {
            for (phase in phases) {
                breathingPhase = phase
                delay(4000L)
            }
        }
        breathingCompleted = true
        breathingActive = false
        breathingPhase = "Session complete! Notice how your shoulders feel."
    }

    val targetScale by animateFloatAsState(
        targetValue = when {
            !breathingActive -> 1f
            breathingPhase.startsWith("Inhale") -> 1.25f
            breathingPhase.startsWith("Hold") -> 1.25f
            else -> 0.9f
        },
        animationSpec = tween(durationMillis = 1200),
        label = "breathing_scale"
    )

    val moodLabels = mapOf(1 to "Low", 2 to "Tired", 3 to "Balanced", 4 to "Calm", 5 to "Energized")

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Mental Wellness & Support",
                subtitle = "Private journal, mood analytics & breathing",
                onBack = onBack
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SafetyNoticeBanner(
                    text = "End-to-end user isolated: your private mental health journal and mood entries are accessible only to your signed-in account."
                )
            }

            // Guided Breathing & Meditation
            item {
                LifeCareCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Rounded.Air, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                            Text("Guided Breathing & Meditation", style = MaterialTheme.typography.titleMedium)
                        }
                        if (breathingCompleted) {
                            StatusBadge("Completed", BadgeTone.SUCCESS)
                        }
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(148.dp)
                            .clip(RoundedCornerShape(16.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.img_wellness_mind),
                            contentDescription = "Calm breathing background",
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Crop
                        )
                        Box(
                            modifier = Modifier
                                .size(92.dp)
                                .scale(targetScale)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.secondary.copy(alpha = 0.85f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                Icons.Rounded.SelfImprovement,
                                contentDescription = "Breathing guide",
                                tint = MaterialTheme.colorScheme.onSecondary,
                                modifier = Modifier.size(40.dp)
                            )
                        }
                    }
                    Text(breathingPhase, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { breathingActive = !breathingActive }) {
                            Text(if (breathingActive) "Stop Session" else "Start 4-4-4-4 Breathing")
                        }
                        OutlinedButton(onClick = onBookCounselor) {
                            Text("Book Counselor")
                        }
                    }
                }
            }

            // Daily Mood, Sleep & Private Journal
            item {
                LifeCareCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(18.dp))
                        Text("Daily Mental Check-In & Private Journal", style = MaterialTheme.typography.titleMedium)
                    }
                    Text("How are you feeling today?", style = MaterialTheme.typography.labelLarge)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        moodLabels.forEach { (score, label) ->
                            FilterChip(
                                selected = selectedMood == score,
                                onClick = { selectedMood = score },
                                label = { Text("$score • $label") }
                            )
                        }
                    }

                    Text("Sleep Last Night: ${"%.1f".format(sleepHours)} hrs", style = MaterialTheme.typography.labelLarge)
                    Slider(
                        value = sleepHours,
                        onValueChange = { sleepHours = it },
                        valueRange = 0f..14f
                    )

                    Text("Stress Level: $stressLevel / 10", style = MaterialTheme.typography.labelLarge)
                    Slider(
                        value = stressLevel.toFloat(),
                        onValueChange = { stressLevel = it.toInt() },
                        valueRange = 1f..10f,
                        steps = 8
                    )

                    OutlinedTextField(
                        value = journalText,
                        onValueChange = { journalText = it },
                        label = { Text("Private Reflection / Gratitude Journal") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Button(
                        onClick = {
                            onSaveMoodLog(
                                MoodLog(
                                    moodScore = selectedMood,
                                    moodLabel = moodLabels[selectedMood] ?: "Balanced",
                                    sleepHours = sleepHours.toDouble(),
                                    stressLevel = stressLevel,
                                    journalEntry = journalText.trim(),
                                    breathingCompleted = breathingCompleted
                                )
                            )
                            journalText = ""
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Save Private Check-In")
                    }
                }
            }

            // Crisis / Immediate Support
            item {
                LifeCareCard(containerColor = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.55f)) {
                    Text("Need Immediate Emotional Support?", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "If you feel overwhelmed or unsafe, reach a trained crisis counselor or local emergency care immediately (e.g., Tele-MANAS 14416 / 112 / 988).",
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedButton(onClick = onOpenCrisisHelp) {
                        Text("Open Emergency Helplines & SOS")
                    }
                }
            }

            when (moodLogsState) {
                is UiState.Loading -> item { LoadingCard("Loading private mood history...") }
                is UiState.Error -> item { SafetyNoticeBanner(moodLogsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val logs = moodLogsState.data
                    if (logs.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Psychology,
                                title = "No Check-Ins Recorded Yet",
                                subtitle = "Log your daily mood, sleep hours, and thoughts privately above."
                            )
                        }
                    } else {
                        item {
                            LifeCareCard {
                                Text("Mood Analytics Trend", style = MaterialTheme.typography.titleMedium)
                                VitalTrendChart(
                                    values = logs.take(10).map { it.moodScore.toDouble() },
                                    lineColor = MaterialTheme.colorScheme.secondary
                                )
                            }
                        }
                        items(logs, key = { it.id }) { log ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("${log.moodLabel} (${log.moodScore}/5)", style = MaterialTheme.typography.titleMedium)
                                    StatusBadge("Sleep ${"%.1f".format(log.sleepHours)}h • Stress ${log.stressLevel}/10", BadgeTone.TEAL)
                                }
                                if (log.journalEntry.isNotBlank()) {
                                    Text(log.journalEntry, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
