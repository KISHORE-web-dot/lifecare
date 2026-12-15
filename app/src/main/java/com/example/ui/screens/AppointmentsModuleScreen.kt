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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.VideoCall
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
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
import androidx.compose.ui.unit.dp
import com.example.core.UiState
import com.example.data.model.Appointment
import com.example.data.model.ConsultationMode
import com.example.data.model.DoctorProfile
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AppointmentsModuleScreen(
    isRuralConnectMode: Boolean,
    patientName: String,
    preferredLanguage: String,
    lowBandwidthMode: Boolean,
    doctorsState: UiState<List<DoctorProfile>>,
    appointmentsState: UiState<List<Appointment>>,
    onBookAppointment: (DoctorProfile, String, String, String, String) -> Unit,
    onUpdateAppointment: (String, String, String, String) -> Unit,
    onToggleLanguage: (String) -> Unit,
    onToggleLowBandwidth: (Boolean) -> Unit,
    onBack: (() -> Unit)? = null
) {
    var searchQuery by remember { mutableStateOf("") }
    var verifiedOnly by remember { mutableStateOf(false) }
    var ruralModeOnly by remember { mutableStateOf(isRuralConnectMode) }
    var selectedDoctorForBooking by remember { mutableStateOf<DoctorProfile?>(null) }

    val isTamil = preferredLanguage == "ta"

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = if (isRuralConnectMode) "Rural Healthcare Connect" else "Doctor Appointments",
                subtitle = if (isRuralConnectMode) {
                    if (isTamil) "கிராமப்புற தொலை மருத்துவம் (தமிழ் / EN)" else "Telemedicine in Tamil & English + Low-Bandwidth"
                } else {
                    "Verified credentials, slots & tele-consultations"
                },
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
            if (isRuralConnectMode) {
                item {
                    LifeCareCard(containerColor = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.45f)) {
                        Text(
                            if (isTamil) "மொழி மற்றும் இணைப்பு அமைப்புகள்" else "Rural Access & Language Controls",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Language / மொழி", style = MaterialTheme.typography.bodyMedium)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilterChip(
                                    selected = preferredLanguage == "en",
                                    onClick = { onToggleLanguage("en") },
                                    label = { Text("English") }
                                )
                                FilterChip(
                                    selected = preferredLanguage == "ta",
                                    onClick = { onToggleLanguage("ta") },
                                    label = { Text("தமிழ்") }
                                )
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Low-Bandwidth Text/Audio Priority", style = MaterialTheme.typography.bodySmall)
                            Switch(checked = lowBandwidthMode, onCheckedChange = onToggleLowBandwidth)
                        }
                    }
                }
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = { Text("Search by doctor name, specialty, or location") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.padding(4.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = verifiedOnly,
                        onClick = { verifiedOnly = !verifiedOnly },
                        label = { Text("Verified Only") }
                    )
                    FilterChip(
                        selected = ruralModeOnly,
                        onClick = { ruralModeOnly = !ruralModeOnly },
                        label = { Text("Telemedicine Ready") }
                    )
                }
            }

            item { Text("Available Doctors", style = MaterialTheme.typography.titleLarge) }

            when (doctorsState) {
                is UiState.Loading -> item { LoadingCard("Loading doctors directory...") }
                is UiState.Error -> item { SafetyNoticeBanner(doctorsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val q = searchQuery.trim().lowercase()
                    val filtered = doctorsState.data.filter { doc ->
                        val matchesQ = q.isEmpty() ||
                            doc.name.lowercase().contains(q) ||
                            doc.specialty.lowercase().contains(q) ||
                            doc.location.lowercase().contains(q)
                        val matchesVerified = !verifiedOnly || doc.verified
                        val matchesTele = !ruralModeOnly || doc.telemedicineReady
                        matchesQ && matchesVerified && matchesTele
                    }

                    if (filtered.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = if (isRuralConnectMode) Icons.Rounded.VideoCall else Icons.Rounded.CalendarMonth,
                                title = "No Matching Doctors Found",
                                subtitle = "Doctors can register via the Doctor Portal, or enable Debug Demo Data in Profile to test bookings."
                            )
                        }
                    } else {
                        items(filtered, key = { it.id }) { doc ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(doc.name, style = MaterialTheme.typography.titleMedium)
                                        Text("${doc.specialty} • ${doc.qualification}", style = MaterialTheme.typography.bodySmall)
                                        Text("${doc.location} • ${doc.experienceYears} yrs exp", style = MaterialTheme.typography.bodySmall)
                                        Text("Languages: ${doc.languagesCsv}", style = MaterialTheme.typography.labelSmall)
                                    }
                                    StatusBadge(
                                        text = if (doc.verified) "Verified" else "Unverified",
                                        tone = if (doc.verified) BadgeTone.SUCCESS else BadgeTone.WARNING,
                                        showVerifiedIcon = doc.verified
                                    )
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "Fee: ₹${doc.consultationFee.toInt()}",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Button(onClick = { selectedDoctorForBooking = doc }) {
                                        Text(if (isTamil) "பதிவு செய்" else "Book Slot")
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item { Text("Your Appointments & Prescriptions", style = MaterialTheme.typography.titleLarge) }

            when (appointmentsState) {
                is UiState.Loading -> item { LoadingCard("Loading your appointments...") }
                is UiState.Error -> item { SafetyNoticeBanner(appointmentsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val appts = appointmentsState.data
                    if (appts.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.CalendarMonth,
                                title = "No Appointments Yet",
                                subtitle = "Booked online video/audio/text or in-person consultations appear here."
                            )
                        }
                    } else {
                        items(appts, key = { it.id }) { appt ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(appt.doctorName, style = MaterialTheme.typography.titleMedium)
                                        Text("${appt.specialty} • ${appt.consultationMode}", style = MaterialTheme.typography.bodySmall)
                                        Text("Slot: ${appt.slotLabel} • ₹${appt.feeAmount.toInt()}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(
                                        text = appt.status,
                                        tone = when (appt.status) {
                                            "CONFIRMED", "COMPLETED" -> BadgeTone.SUCCESS
                                            "CANCELLED" -> BadgeTone.EMERGENCY
                                            else -> BadgeTone.INFO
                                        }
                                    )
                                }
                                if (appt.prescriptionNotes.isNotBlank()) {
                                    SafetyNoticeBanner("Digital Prescription / Notes: ${appt.prescriptionNotes}")
                                }
                                if (appt.status != "CANCELLED" && appt.status != "COMPLETED") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(
                                            onClick = {
                                                onUpdateAppointment(
                                                    appt.id,
                                                    "RESCHEDULED",
                                                    "Next Day 11:00 AM",
                                                    appt.consultationMode
                                                )
                                            }
                                        ) { Text("Reschedule") }
                                        TextButton(
                                            onClick = {
                                                onUpdateAppointment(
                                                    appt.id,
                                                    "CANCELLED",
                                                    appt.slotLabel,
                                                    appt.consultationMode
                                                )
                                            }
                                        ) { Text("Cancel") }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    selectedDoctorForBooking?.let { doctor ->
        BookAppointmentDialog(
            doctor = doctor,
            lowBandwidthMode = lowBandwidthMode,
            onDismiss = { selectedDoctorForBooking = null },
            onConfirm = { mode, slot ->
                onBookAppointment(doctor, patientName, mode.name, slot, preferredLanguage)
                selectedDoctorForBooking = null
            }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BookAppointmentDialog(
    doctor: DoctorProfile,
    lowBandwidthMode: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (ConsultationMode, String) -> Unit
) {
    val slots = remember(doctor.slotsCsv) {
        doctor.slotsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }
            .ifEmpty { listOf("10:00 AM", "03:00 PM", "06:00 PM") }
    }
    var selectedSlot by remember { mutableStateOf(slots.first()) }
    var selectedMode by remember {
        mutableStateOf(
            if (lowBandwidthMode) ConsultationMode.ONLINE_AUDIO else ConsultationMode.ONLINE_VIDEO
        )
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Book with ${doctor.name}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Fee: ₹${doctor.consultationFee.toInt()} • Indicative payment at clinic / tele-desk", style = MaterialTheme.typography.bodySmall)
                Text("Consultation Mode", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    ConsultationMode.entries.forEach { mode ->
                        FilterChip(
                            selected = selectedMode == mode,
                            onClick = { selectedMode = mode },
                            label = { Text(mode.label) }
                        )
                    }
                }
                Text("Available Slots", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    slots.forEach { slot ->
                        FilterChip(
                            selected = selectedSlot == slot,
                            onClick = { selectedSlot = slot },
                            label = { Text(slot) }
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = { onConfirm(selectedMode, selectedSlot) }) {
                Text("Confirm Booking")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}
