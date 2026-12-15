package com.example.ui.screens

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Elderly
import androidx.compose.material.icons.rounded.Emergency
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.Woman
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.core.UiState
import com.example.data.model.CaregiverLink
import com.example.data.model.CycleLog
import com.example.data.model.MedicineItem
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge
import com.example.ui.theme.EmergencyRed
import com.example.ui.theme.SuccessGreen

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WomensHealthModuleScreen(
    cyclesState: UiState<List<CycleLog>>,
    onAddCycleLog: (CycleLog) -> Unit,
    onBookObgyn: () -> Unit,
    onBack: () -> Unit
) {
    var startDate by remember { mutableStateOf("2026-12-01") }
    var cycleLength by remember { mutableStateOf("28") }
    var periodDays by remember { mutableStateOf("5") }
    var pregnancyWeek by remember { mutableStateOf("0") }
    var symptoms by remember { mutableStateOf("") }
    var privateNote by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Women's Healthcare",
                subtitle = "Private cycle calendar, maternity & wellness",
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
                    text = "Strict Reproductive Privacy: Menstrual, pregnancy, and symptom records are stored strictly under your private user account."
                )
            }

            item {
                LifeCareCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null)
                        Text("Log Menstrual Cycle / Maternity Check-In", style = MaterialTheme.typography.titleMedium)
                    }
                    OutlinedTextField(
                        value = startDate,
                        onValueChange = { startDate = it },
                        label = { Text("Period Start Date (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = cycleLength,
                            onValueChange = { cycleLength = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Cycle Days") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = periodDays,
                            onValueChange = { periodDays = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Period Days") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = pregnancyWeek,
                            onValueChange = { pregnancyWeek = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Preg. Week") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Cramps", "Fatigue", "Headache", "Nausea", "Mood shift").forEach { sym ->
                            FilterChip(
                                selected = symptoms.contains(sym),
                                onClick = {
                                    symptoms = if (symptoms.contains(sym)) {
                                        symptoms.replace(sym, "").trim(',', ' ')
                                    } else {
                                        listOf(symptoms, sym).filter { it.isNotBlank() }.joinToString(", ")
                                    }
                                },
                                label = { Text(sym) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = privateNote,
                        onValueChange = { privateNote = it },
                        label = { Text("Private Health Journal Note") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                onAddCycleLog(
                                    CycleLog(
                                        startDate = startDate.trim().ifBlank { "2026-12-01" },
                                        cycleLengthDays = cycleLength.toIntOrNull()?.coerceIn(15, 90) ?: 28,
                                        periodDays = periodDays.toIntOrNull()?.coerceIn(1, 20) ?: 5,
                                        symptoms = symptoms.trim(),
                                        pregnancyWeek = pregnancyWeek.toIntOrNull()?.coerceIn(0, 45) ?: 0,
                                        privateNote = privateNote.trim()
                                    )
                                )
                                privateNote = ""
                            },
                            modifier = Modifier.weight(1f)
                        ) { Text("Save Private Log") }
                        OutlinedButton(onClick = onBookObgyn, modifier = Modifier.weight(1f)) {
                            Text("Book OB/GYN")
                        }
                    }
                }
            }

            item {
                LifeCareCard(containerColor = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.4f)) {
                    Text("Reproductive & Prenatal Education", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "• Typical adult menstrual cycles range from 21 to 35 days.\n• Iron, folate-rich foods, and hydration support energy during menstruation & pregnancy.\n• Seek timely OB/GYN advice for severe pelvic pain, heavy bleeding, or pregnancy warning signs.",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }

            when (cyclesState) {
                is UiState.Loading -> item { LoadingCard("Loading private cycle history...") }
                is UiState.Error -> item { SafetyNoticeBanner(cyclesState.message, isUrgent = true) }
                is UiState.Success -> {
                    val logs = cyclesState.data
                    if (logs.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Woman,
                                title = "No Cycle Logs Yet",
                                subtitle = "Track period start dates, symptoms, or pregnancy weeks privately above."
                            )
                        }
                    } else {
                        items(logs, key = { it.id }) { log ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Start: ${log.startDate}", style = MaterialTheme.typography.titleMedium)
                                    StatusBadge("${log.cycleLengthDays}d cycle / ${log.periodDays}d flow", BadgeTone.TEAL)
                                }
                                if (log.pregnancyWeek > 0) {
                                    StatusBadge("Pregnancy Week ${log.pregnancyWeek}", BadgeTone.INFO)
                                }
                                if (log.symptoms.isNotBlank()) {
                                    Text("Symptoms: ${log.symptoms}", style = MaterialTheme.typography.bodySmall)
                                }
                                if (log.privateNote.isNotBlank()) {
                                    Text(log.privateNote, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ElderlyCareModuleScreen(
    elderlyMode: Boolean,
    caregiverLinksState: UiState<List<CaregiverLink>>,
    medicinesState: UiState<List<MedicineItem>>,
    onToggleElderlyMode: (Boolean) -> Unit,
    onAddCaregiverLink: (CaregiverLink) -> Unit,
    onUpdateWellness: (String, String) -> Unit,
    onOpenMedicines: () -> Unit,
    onOpenSos: () -> Unit,
    onBack: () -> Unit
) {
    var showLinkDialog by remember { mutableStateOf(false) }
    val links = (caregiverLinksState as? UiState.Success)?.data.orEmpty()
    val meds = (medicinesState as? UiState.Success)?.data.orEmpty()

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Elderly Care & Family Hub",
                subtitle = "Accessible controls, wellness check-ins & caregiver alerts",
                onBack = onBack
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                LifeCareCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("Easy-to-Read Large UI Mode", style = MaterialTheme.typography.titleMedium)
                            Text("Enlarges text & boosts contrast across the entire app", style = MaterialTheme.typography.bodySmall)
                        }
                        Switch(checked = elderlyMode, onCheckedChange = onToggleElderlyMode)
                    }
                }
            }

            // Large accessible quick actions
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Button(
                        onClick = onOpenMedicines,
                        shape = RoundedCornerShape(18.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(74.dp)
                    ) {
                        Icon(Icons.Rounded.Medication, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Medicines (${meds.size})", style = MaterialTheme.typography.titleMedium)
                    }
                    Button(
                        onClick = onOpenSos,
                        colors = ButtonDefaults.buttonColors(containerColor = EmergencyRed),
                        shape = RoundedCornerShape(18.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(74.dp)
                    ) {
                        Icon(Icons.Rounded.Emergency, contentDescription = null, tint = Color.White)
                        Spacer(Modifier.width(8.dp))
                        Text("SOS Help", color = Color.White, style = MaterialTheme.typography.titleMedium)
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Caregiver & Daily Wellness Check-Ins", style = MaterialTheme.typography.titleLarge)
                    TextButton(onClick = { showLinkDialog = true }) {
                        Icon(Icons.Rounded.Add, contentDescription = null)
                        Text("Link Family")
                    }
                }
            }

            when (caregiverLinksState) {
                is UiState.Loading -> item { LoadingCard("Loading caregiver links...") }
                is UiState.Error -> item { SafetyNoticeBanner(caregiverLinksState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (links.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Elderly,
                                title = "No Family Caregivers Linked",
                                subtitle = "Link a family caregiver to share medicine adherence, daily wellness check-ins, and SOS alerts.",
                                action = {
                                    Button(onClick = { showLinkDialog = true }) {
                                        Text("Add Caregiver Profile")
                                    }
                                }
                            )
                        }
                    } else {
                        items(links, key = { it.id }) { link ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text("${link.elderlyName} ↔ ${link.caregiverName}", style = MaterialTheme.typography.titleMedium)
                                        Text("Relation: ${link.relationship}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(
                                        text = link.wellnessStatus,
                                        tone = when (link.wellnessStatus) {
                                            "GOOD" -> BadgeTone.SUCCESS
                                            "NEEDS_ATTENTION" -> BadgeTone.EMERGENCY
                                            else -> BadgeTone.WARNING
                                        }
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Button(
                                        onClick = { onUpdateWellness(link.id, "GOOD") },
                                        colors = ButtonDefaults.buttonColors(containerColor = SuccessGreen),
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(52.dp)
                                    ) {
                                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = Color.White)
                                        Spacer(Modifier.width(6.dp))
                                        Text("I'm Good", color = Color.White)
                                    }
                                    OutlinedButton(
                                        onClick = { onUpdateWellness(link.id, "NEEDS_ATTENTION") },
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(52.dp)
                                    ) {
                                        Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = EmergencyRed)
                                        Spacer(Modifier.width(6.dp))
                                        Text("Need Help", color = EmergencyRed)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showLinkDialog) {
        var elderlyName by remember { mutableStateOf("") }
        var caregiverName by remember { mutableStateOf("") }
        var caregiverEmail by remember { mutableStateOf("") }
        var relation by remember { mutableStateOf("Son / Daughter") }

        AlertDialog(
            onDismissRequest = { showLinkDialog = false },
            title = { Text("Link Elderly Care & Family Caregiver") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = elderlyName,
                        onValueChange = { elderlyName = it },
                        label = { Text("Elderly Family Member Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = caregiverName,
                        onValueChange = { caregiverName = it },
                        label = { Text("Caregiver Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = caregiverEmail,
                        onValueChange = { caregiverEmail = it },
                        label = { Text("Caregiver Email (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = relation,
                        onValueChange = { relation = it },
                        label = { Text("Relationship") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (elderlyName.trim().isNotEmpty() && caregiverName.trim().isNotEmpty()) {
                            onAddCaregiverLink(
                                CaregiverLink(
                                    elderlyName = elderlyName.trim(),
                                    caregiverName = caregiverName.trim(),
                                    caregiverEmail = caregiverEmail.trim(),
                                    relationship = relation.trim(),
                                    wellnessStatus = "PENDING"
                                )
                            )
                            showLinkDialog = false
                        }
                    }
                ) { Text("Link Caregiver") }
            },
            dismissButton = { TextButton(onClick = { showLinkDialog = false }) { Text("Cancel") } }
        )
    }
}
