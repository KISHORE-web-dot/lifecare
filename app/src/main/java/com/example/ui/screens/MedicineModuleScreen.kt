package com.example.ui.screens

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.core.UiState
import com.example.data.model.MedicineItem
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicineModuleScreen(
    medicinesState: UiState<List<MedicineItem>>,
    onAddMedicine: (MedicineItem) -> Unit,
    onMarkStatus: (MedicineItem, String) -> Unit,
    onDeleteMedicine: (String) -> Unit,
    onBack: () -> Unit
) {
    var showAddDialog by remember { mutableStateOf(false) }
    var notifNote by remember { mutableStateOf<String?>(null) }

    val notifLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        notifNote = if (granted) {
            "Reminder notifications enabled for upcoming medicine doses."
        } else {
            "Notification permission declined; in-app reminder badges remain active."
        }
    }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Smart Medicine Reminder",
                subtitle = "Schedules, adherence & low-stock alerts",
                onBack = onBack,
                actions = {
                    IconButton(
                        onClick = {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            } else {
                                notifNote = "Reminder alerts are active for scheduled doses."
                            }
                        }
                    ) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = "Enable reminder alerts")
                    }
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showAddDialog = true },
                modifier = Modifier.testTag("add_medicine_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Add medicine")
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
            if (notifNote != null) {
                item { SafetyNoticeBanner(text = notifNote!!) }
            }

            when (medicinesState) {
                is UiState.Loading -> item { LoadingCard("Loading medicine schedule...") }
                is UiState.Error -> item { SafetyNoticeBanner(medicinesState.message, isUrgent = true) }
                is UiState.Success -> {
                    val meds = medicinesState.data
                    val total = meds.size.coerceAtLeast(1)
                    val takenCount = meds.count { it.lastStatus == "TAKEN" }
                    val adherence = if (meds.isEmpty()) 0f else takenCount.toFloat() / total.toFloat()
                    val lowStockMeds = meds.filter { it.remainingQuantity <= it.lowStockThreshold }

                    item {
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text("Adherence Dashboard", style = MaterialTheme.typography.titleMedium)
                                    Text(
                                        text = "$takenCount of ${meds.size} active medicines taken today",
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                }
                                StatusBadge(
                                    text = "${(adherence * 100).toInt()}%",
                                    tone = if (adherence >= 0.7f) BadgeTone.SUCCESS else BadgeTone.INFO
                                )
                            }
                            LinearProgressIndicator(
                                progress = { adherence },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(8.dp)
                            )
                            if (lowStockMeds.isNotEmpty()) {
                                SafetyNoticeBanner(
                                    text = "Refill needed: ${lowStockMeds.joinToString { "${it.name} (${it.remainingQuantity} left)" }}",
                                    isUrgent = true
                                )
                            }
                        }
                    }

                    if (meds.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Medication,
                                title = "No Medicines Added Yet",
                                subtitle = "Tap + to schedule daily, weekly, or custom reminders and track refills.",
                                action = {
                                    Button(onClick = { showAddDialog = true }) {
                                        Text("Add First Medicine")
                                    }
                                }
                            )
                        }
                    } else {
                        items(meds, key = { it.id }) { med ->
                            val lowStock = med.remainingQuantity <= med.lowStockThreshold
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(med.name, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${med.dosage} • ${med.frequency} at ${med.scheduleTime}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Text(
                                            "Remaining: ${med.remainingQuantity} units • Duration: ${med.durationDays} days",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                    IconButton(onClick = { onDeleteMedicine(med.id) }) {
                                        Icon(Icons.Rounded.Delete, contentDescription = "Delete ${med.name}")
                                    }
                                }

                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    StatusBadge(
                                        text = med.lastStatus,
                                        tone = when (med.lastStatus) {
                                            "TAKEN" -> BadgeTone.SUCCESS
                                            "SKIPPED" -> BadgeTone.WARNING
                                            "MISSED" -> BadgeTone.EMERGENCY
                                            else -> BadgeTone.INFO
                                        }
                                    )
                                    if (lowStock) {
                                        StatusBadge("Low Stock", BadgeTone.EMERGENCY)
                                    }
                                    if (med.sharedWithCaregiver) {
                                        StatusBadge("Shared w/ Family", BadgeTone.TEAL)
                                    }
                                }

                                FlowRow(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Button(onClick = { onMarkStatus(med, "TAKEN") }) {
                                        Text("Mark Taken")
                                    }
                                    OutlinedButton(onClick = { onMarkStatus(med, "SKIPPED") }) {
                                        Text("Skip")
                                    }
                                    OutlinedButton(onClick = { onMarkStatus(med, "MISSED") }) {
                                        Text("Missed")
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        AddMedicineDialog(
            onDismiss = { showAddDialog = false },
            onConfirm = { item ->
                onAddMedicine(item)
                showAddDialog = false
            }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AddMedicineDialog(
    onDismiss: () -> Unit,
    onConfirm: (MedicineItem) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var dosage by remember { mutableStateOf("") }
    var frequency by remember { mutableStateOf("DAILY") }
    var scheduleTime by remember { mutableStateOf("08:00 AM") }
    var durationText by remember { mutableStateOf("30") }
    var qtyText by remember { mutableStateOf("30") }
    var thresholdText by remember { mutableStateOf("5") }
    var shareWithCaregiver by remember { mutableStateOf(true) }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add Medicine Reminder") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Medicine Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = dosage,
                    onValueChange = { dosage = it },
                    label = { Text("Dosage (e.g., 500 mg, 1 tablet)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("DAILY", "WEEKLY", "CUSTOM").forEach { freq ->
                        FilterChip(
                            selected = frequency == freq,
                            onClick = { frequency = freq },
                            label = { Text(freq) }
                        )
                    }
                }
                OutlinedTextField(
                    value = scheduleTime,
                    onValueChange = { scheduleTime = it },
                    label = { Text("Reminder Time (e.g., 08:00 AM, 08:00 PM)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = durationText,
                        onValueChange = { durationText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Days") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = qtyText,
                        onValueChange = { qtyText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Stock Qty") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = thresholdText,
                        onValueChange = { thresholdText = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Low Alert") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Share schedule with caregiver", style = MaterialTheme.typography.bodySmall)
                    Switch(checked = shareWithCaregiver, onCheckedChange = { shareWithCaregiver = it })
                }
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Instructions (optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (name.trim().isNotEmpty() && dosage.trim().isNotEmpty()) {
                        onConfirm(
                            MedicineItem(
                                name = name.trim(),
                                dosage = dosage.trim(),
                                frequency = frequency,
                                scheduleTime = scheduleTime.trim().ifBlank { "08:00 AM" },
                                durationDays = durationText.toIntOrNull()?.coerceIn(1, 3650) ?: 30,
                                remainingQuantity = qtyText.toIntOrNull()?.coerceIn(0, 10000) ?: 30,
                                lowStockThreshold = thresholdText.toIntOrNull()?.coerceIn(0, 500) ?: 5,
                                sharedWithCaregiver = shareWithCaregiver,
                                notes = notes.trim()
                            )
                        )
                    }
                }
            ) { Text("Save") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}
