package com.example.ui.screens

import android.content.Intent
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.core.UiState
import com.example.data.model.HealthMetricType
import com.example.data.model.HealthReading
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge
import com.example.ui.components.VitalTrendChart
import java.io.File
import java.io.FileOutputStream

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HealthTrackerModuleScreen(
    readingsState: UiState<List<HealthReading>>,
    patientName: String,
    onAddReading: (HealthReading) -> Unit,
    onExportFeedback: (String) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var selectedFilter by remember { mutableStateOf(HealthMetricType.BLOOD_PRESSURE) }
    var showLogDialog by remember { mutableStateOf(false) }
    var heightCm by remember { mutableStateOf("170") }
    var weightKg by remember { mutableStateOf("68") }

    val readings = (readingsState as? UiState.Success)?.data.orEmpty()
    val filteredReadings = readings.filter { it.metricType == selectedFilter.name }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Personal Health Tracker",
                subtitle = "Vitals, BMI, trends & PDF export",
                onBack = onBack,
                actions = {
                    IconButton(
                        onClick = {
                            val pdfFile = generateHealthPdfReport(context.cacheDir, patientName, readings)
                            val shareText = buildString {
                                appendLine("LifeCare Personal Health Summary - $patientName")
                                appendLine("Note: Monitored for wellness & doctor review (non-diagnostic).")
                                readings.take(12).forEach { r ->
                                    val sec = r.valueSecondary?.let { "/${it.toInt()}" } ?: ""
                                    appendLine("- ${r.metricType}: ${r.valuePrimary}$sec ${r.unit} (${r.notes})")
                                }
                            }
                            onExportFeedback("PDF saved to ${pdfFile.name} & summary prepared for sharing.")
                            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"
                                putExtra(Intent.EXTRA_SUBJECT, "LifeCare Health Report - $patientName")
                                putExtra(Intent.EXTRA_TEXT, shareText)
                            }
                            context.startActivity(Intent.createChooser(sendIntent, "Share Health Report with Doctor"))
                        }
                    ) {
                        Icon(Icons.Rounded.PictureAsPdf, contentDescription = "Export and share PDF report")
                    }
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = { showLogDialog = true }) {
                Icon(Icons.Rounded.Add, contentDescription = "Log health reading")
            }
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
                SafetyNoticeBanner(text = stringResource(id = R.string.vitals_disclaimer))
            }

            item {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    HealthMetricType.entries.forEach { metric ->
                        FilterChip(
                            selected = selectedFilter == metric,
                            onClick = { selectedFilter = metric },
                            label = { Text(metric.label) }
                        )
                    }
                }
            }

            item {
                LifeCareCard {
                    Text("${selectedFilter.label} Trend", style = MaterialTheme.typography.titleMedium)
                    Text(selectedFilter.normalHint, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (filteredReadings.isEmpty()) {
                        Text("Log at least 1 reading to view trend chart.", style = MaterialTheme.typography.bodySmall)
                    } else {
                        VitalTrendChart(values = filteredReadings.take(10).map { it.valuePrimary })
                    }
                }
            }

            // Interactive BMI Calculator
            item {
                val hMeters = (heightCm.toDoubleOrNull() ?: 0.0) / 100.0
                val wKg = weightKg.toDoubleOrNull() ?: 0.0
                val bmi = if (hMeters > 0.5 && wKg > 10.0) wKg / (hMeters * hMeters) else 0.0
                LifeCareCard {
                    Text("BMI Calculator", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = heightCm,
                            onValueChange = { heightCm = it.filter { ch -> ch.isDigit() || ch == '.' } },
                            label = { Text("Height (cm)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = weightKg,
                            onValueChange = { weightKg = it.filter { ch -> ch.isDigit() || ch == '.' } },
                            label = { Text("Weight (kg)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    if (bmi > 0.0) {
                        StatusBadge(
                            text = "BMI: ${"%.1f".format(bmi)}",
                            tone = BadgeTone.TEAL
                        )
                    }
                }
            }

            when (readingsState) {
                is UiState.Loading -> item { LoadingCard("Loading health logs...") }
                is UiState.Error -> item { SafetyNoticeBanner(readingsState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (filteredReadings.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Favorite,
                                title = "No ${selectedFilter.label} Logs",
                                subtitle = "Tap + to manually record today's measurement."
                            )
                        }
                    } else {
                        items(filteredReadings, key = { it.id }) { reading ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    val displayVal = if (reading.valueSecondary != null) {
                                        "${reading.valuePrimary.toInt()}/${reading.valueSecondary.toInt()} ${reading.unit}"
                                    } else {
                                        "${reading.valuePrimary} ${reading.unit}"
                                    }
                                    Text(displayVal, style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
                                    StatusBadge(selectedFilter.label, BadgeTone.INFO)
                                }
                                if (reading.notes.isNotBlank()) {
                                    Text(reading.notes, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showLogDialog) {
        LogVitalDialog(
            initialMetric = selectedFilter,
            onDismiss = { showLogDialog = false },
            onConfirm = { reading ->
                onAddReading(reading)
                showLogDialog = false
            }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LogVitalDialog(
    initialMetric: HealthMetricType,
    onDismiss: () -> Unit,
    onConfirm: (HealthReading) -> Unit
) {
    var metric by remember { mutableStateOf(initialMetric) }
    var primary by remember { mutableStateOf("") }
    var secondary by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Log Health Reading") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    HealthMetricType.entries.forEach { m ->
                        FilterChip(
                            selected = metric == m,
                            onClick = { metric = m },
                            label = { Text(m.label) }
                        )
                    }
                }
                OutlinedTextField(
                    value = primary,
                    onValueChange = { primary = it.filter { ch -> ch.isDigit() || ch == '.' } },
                    label = {
                        Text(if (metric == HealthMetricType.BLOOD_PRESSURE) "Systolic (${metric.unit})" else "Reading (${metric.unit})")
                    },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (metric == HealthMetricType.BLOOD_PRESSURE) {
                    OutlinedTextField(
                        value = secondary,
                        onValueChange = { secondary = it.filter { ch -> ch.isDigit() || ch == '.' } },
                        label = { Text("Diastolic (mmHg)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Notes (e.g., Fasting, Resting)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val p = primary.toDoubleOrNull() ?: return@Button
                    val s = if (metric == HealthMetricType.BLOOD_PRESSURE) secondary.toDoubleOrNull() else null
                    onConfirm(
                        HealthReading(
                            metricType = metric.name,
                            valuePrimary = p,
                            valueSecondary = s,
                            unit = metric.unit,
                            notes = notes.trim()
                        )
                    )
                }
            ) { Text("Save") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

private fun generateHealthPdfReport(
    cacheDir: File,
    patientName: String,
    readings: List<HealthReading>
): File {
    val document = PdfDocument()
    val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
    val page = document.startPage(pageInfo)
    val canvas = page.canvas
    val titlePaint = Paint().apply { textSize = 18f; isFakeBoldText = true }
    val bodyPaint = Paint().apply { textSize = 12f }

    var y = 50f
    canvas.drawText("LifeCare Personal Health Report", 40f, y, titlePaint)
    y += 24f
    canvas.drawText("Patient: $patientName", 40f, y, bodyPaint)
    y += 20f
    canvas.drawText("Disclaimer: Informational tracking log only; not an automated diagnosis.", 40f, y, bodyPaint)
    y += 30f

    readings.take(25).forEach { r ->
        val sec = r.valueSecondary?.let { "/${it.toInt()}" } ?: ""
        canvas.drawText("${r.metricType}: ${r.valuePrimary}$sec ${r.unit}  ${r.notes}", 40f, y, bodyPaint)
        y += 20f
    }

    document.finishPage(page)
    val outFile = File(cacheDir, "lifecare_health_report.pdf")
    FileOutputStream(outFile).use { stream ->
        document.writeTo(stream)
    }
    document.close()
    return outFile
}
