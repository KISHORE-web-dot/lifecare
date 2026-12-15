package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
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
import com.example.BuildConfig
import com.example.core.UiState
import com.example.data.model.Appointment
import com.example.data.model.DoctorProfile
import com.example.data.model.EmergencyRequest
import com.example.data.model.HospitalProfile
import com.example.data.model.PharmacyProfile
import com.example.data.model.PharmacyRequest
import com.example.data.model.QueueToken
import com.example.data.model.UserProfile
import com.example.data.model.VerificationStatus
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

@Composable
fun DoctorPortalScreen(
    currentUserId: String,
    defaultName: String,
    doctorsState: UiState<List<DoctorProfile>>,
    doctorAppointmentsState: UiState<List<Appointment>>,
    onSaveDoctorProfile: (DoctorProfile, String?) -> Unit,
    onUpdateAppointment: (String, String, String) -> Unit,
    onBack: () -> Unit
) {
    val myDoctor = (doctorsState as? UiState.Success)?.data?.firstOrNull { it.ownerId == currentUserId }
    var name by remember(myDoctor) { mutableStateOf(myDoctor?.name ?: defaultName) }
    var specialty by remember(myDoctor) { mutableStateOf(myDoctor?.specialty ?: "General Medicine") }
    var location by remember(myDoctor) { mutableStateOf(myDoctor?.location ?: "") }
    var qualification by remember(myDoctor) { mutableStateOf(myDoctor?.qualification ?: "MBBS") }
    var expYears by remember(myDoctor) { mutableStateOf((myDoctor?.experienceYears ?: 5).toString()) }
    var fee by remember(myDoctor) { mutableStateOf((myDoctor?.consultationFee?.toInt() ?: 400).toString()) }
    var languages by remember(myDoctor) { mutableStateOf(myDoctor?.languagesCsv ?: "English, Tamil") }
    var slots by remember(myDoctor) { mutableStateOf(myDoctor?.slotsCsv ?: "09:30 AM,11:30 AM,04:30 PM") }
    var teleReady by remember(myDoctor) { mutableStateOf(myDoctor?.telemedicineReady ?: true) }
    var rxTargetAppt by remember { mutableStateOf<Appointment?>(null) }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Doctor Portal",
                subtitle = "Credentials, availability slots & patient consultations",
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
                LifeCareCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Doctor Practice Profile", style = MaterialTheme.typography.titleMedium)
                        StatusBadge(
                            text = if (myDoctor?.verified == true) "Verified" else "Pending Admin Review",
                            tone = if (myDoctor?.verified == true) BadgeTone.SUCCESS else BadgeTone.WARNING,
                            showVerifiedIcon = myDoctor?.verified == true
                        )
                    }
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Doctor Name") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = specialty, onValueChange = { specialty = it }, label = { Text("Specialty") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = qualification, onValueChange = { qualification = it }, label = { Text("Qualifications") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("Clinic / City") }, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = expYears,
                            onValueChange = { expYears = it.filter { c -> c.isDigit() } },
                            label = { Text("Exp (yrs)") },
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = fee,
                            onValueChange = { fee = it.filter { c -> c.isDigit() } },
                            label = { Text("Fee (₹)") },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    OutlinedTextField(value = languages, onValueChange = { languages = it }, label = { Text("Languages (CSV)") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = slots, onValueChange = { slots = it }, label = { Text("Available Slots (CSV)") }, modifier = Modifier.fillMaxWidth())
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Telemedicine Consultations Ready", style = MaterialTheme.typography.bodySmall)
                        Switch(checked = teleReady, onCheckedChange = { teleReady = it })
                    }
                    Button(
                        onClick = {
                            if (name.trim().isNotEmpty() && specialty.trim().isNotEmpty()) {
                                onSaveDoctorProfile(
                                    DoctorProfile(
                                        name = name.trim(),
                                        specialty = specialty.trim(),
                                        location = location.trim().ifBlank { "Telemedicine" },
                                        qualification = qualification.trim().ifBlank { "MBBS" },
                                        experienceYears = expYears.toIntOrNull() ?: 0,
                                        consultationFee = fee.toDoubleOrNull() ?: 0.0,
                                        languagesCsv = languages.trim(),
                                        slotsCsv = slots.trim(),
                                        telemedicineReady = teleReady
                                    ),
                                    myDoctor?.id
                                )
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (myDoctor == null) "Register Doctor Profile" else "Update Practice Profile")
                    }
                }
            }

            item { Text("Patient Consultation Queue", style = MaterialTheme.typography.titleLarge) }

            when (doctorAppointmentsState) {
                is UiState.Loading -> item { LoadingCard("Loading patient consultations...") }
                is UiState.Error -> item { SafetyNoticeBanner(doctorAppointmentsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val appts = doctorAppointmentsState.data
                    if (appts.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.MedicalServices,
                                title = "No Patient Appointments Yet",
                                subtitle = "Booked patient consultations assigned to your doctor profile appear here."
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
                                        Text(appt.patientName, style = MaterialTheme.typography.titleMedium)
                                        Text("${appt.consultationMode} • ${appt.slotLabel}", style = MaterialTheme.typography.bodySmall)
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
                                    Text("Rx Notes: ${appt.prescriptionNotes}", style = MaterialTheme.typography.bodySmall)
                                }
                                if (appt.status != "COMPLETED" && appt.status != "CANCELLED") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(
                                            onClick = { onUpdateAppointment(appt.id, "CONFIRMED", appt.prescriptionNotes) }
                                        ) { Text("Confirm") }
                                        Button(onClick = { rxTargetAppt = appt }) {
                                            Text("Complete & Write Rx")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    rxTargetAppt?.let { appt ->
        var rxText by remember(appt) { mutableStateOf(appt.prescriptionNotes) }
        AlertDialog(
            onDismissRequest = { rxTargetAppt = null },
            title = { Text("Consultation Notes (${appt.patientName})") },
            text = {
                OutlinedTextField(
                    value = rxText,
                    onValueChange = { rxText = it },
                    label = { Text("Clinical Summary & Prescription Notes") },
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        onUpdateAppointment(appt.id, "COMPLETED", rxText.trim())
                        rxTargetAppt = null
                    }
                ) { Text("Complete Visit") }
            },
            dismissButton = { TextButton(onClick = { rxTargetAppt = null }) { Text("Cancel") } }
        )
    }
}

@Composable
fun HospitalPortalScreen(
    currentUserId: String,
    hospitalsState: UiState<List<HospitalProfile>>,
    hospitalTokensState: UiState<List<QueueToken>>,
    onSaveHospital: (HospitalProfile, String?) -> Unit,
    onUpdateToken: (String, String, Int) -> Unit,
    onBack: () -> Unit
) {
    val myHospital = (hospitalsState as? UiState.Success)?.data?.firstOrNull { it.ownerId == currentUserId }
    var name by remember(myHospital) { mutableStateOf(myHospital?.name ?: "") }
    var location by remember(myHospital) { mutableStateOf(myHospital?.location ?: "") }
    var departments by remember(myHospital) { mutableStateOf(myHospital?.departmentsCsv ?: "General Medicine,Cardiology,Pediatrics,Emergency") }
    var currentToken by remember(myHospital) { mutableStateOf((myHospital?.currentTokenNumber ?: 1).toString()) }
    var activeCount by remember(myHospital) { mutableStateOf((myHospital?.activeQueueCount ?: 0).toString()) }
    var avgMins by remember(myHospital) { mutableStateOf((myHospital?.avgConsultMinutes ?: 10).toString()) }
    var consultEst by remember(myHospital) { mutableStateOf((myHospital?.consultationEstimate?.toInt() ?: 500).toString()) }
    var diagEst by remember(myHospital) { mutableStateOf((myHospital?.diagnosticEstimate?.toInt() ?: 1200).toString()) }
    var procEst by remember(myHospital) { mutableStateOf((myHospital?.procedureEstimate?.toInt() ?: 15000).toString()) }
    var emergencyPhone by remember(myHospital) { mutableStateOf(myHospital?.emergencyPhone ?: "108") }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Hospital Admin Portal",
                subtitle = "Live OPD queues, departments & cost estimates",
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
                LifeCareCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Hospital Configuration", style = MaterialTheme.typography.titleMedium)
                        StatusBadge(
                            text = if (myHospital?.verified == true) "Verified" else "Pending Review",
                            tone = if (myHospital?.verified == true) BadgeTone.SUCCESS else BadgeTone.WARNING,
                            showVerifiedIcon = myHospital?.verified == true
                        )
                    }
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Hospital Name") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("Address / City") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = departments, onValueChange = { departments = it }, label = { Text("Departments (CSV)") }, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = currentToken, onValueChange = { currentToken = it.filter { c -> c.isDigit() } }, label = { Text("Serving #") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = activeCount, onValueChange = { activeCount = it.filter { c -> c.isDigit() } }, label = { Text("Waiting") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = avgMins, onValueChange = { avgMins = it.filter { c -> c.isDigit() } }, label = { Text("Avg Min") }, modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = consultEst, onValueChange = { consultEst = it.filter { c -> c.isDigit() } }, label = { Text("Consult ₹") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = diagEst, onValueChange = { diagEst = it.filter { c -> c.isDigit() } }, label = { Text("Diag ₹") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = procEst, onValueChange = { procEst = it.filter { c -> c.isDigit() } }, label = { Text("Proc ₹") }, modifier = Modifier.weight(1f))
                    }
                    OutlinedTextField(value = emergencyPhone, onValueChange = { emergencyPhone = it }, label = { Text("Emergency Desk Phone") }, modifier = Modifier.fillMaxWidth())
                    Button(
                        onClick = {
                            if (name.trim().isNotEmpty() && location.trim().isNotEmpty()) {
                                onSaveHospital(
                                    HospitalProfile(
                                        name = name.trim(),
                                        location = location.trim(),
                                        departmentsCsv = departments.trim(),
                                        currentTokenNumber = currentToken.toIntOrNull() ?: 0,
                                        activeQueueCount = activeCount.toIntOrNull() ?: 0,
                                        avgConsultMinutes = avgMins.toIntOrNull()?.coerceAtLeast(1) ?: 10,
                                        consultationEstimate = consultEst.toDoubleOrNull() ?: 500.0,
                                        diagnosticEstimate = diagEst.toDoubleOrNull() ?: 1200.0,
                                        procedureEstimate = procEst.toDoubleOrNull() ?: 15000.0,
                                        emergencyPhone = emergencyPhone.trim()
                                    ),
                                    myHospital?.id
                                )
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (myHospital == null) "Register Hospital" else "Update Hospital Settings")
                    }
                }
            }

            item { Text("Live Patient Queue Tokens", style = MaterialTheme.typography.titleLarge) }

            when (hospitalTokensState) {
                is UiState.Loading -> item { LoadingCard("Loading hospital tokens...") }
                is UiState.Error -> item { SafetyNoticeBanner(hospitalTokensState.message, isUrgent = true) }
                is UiState.Success -> {
                    val tokens = hospitalTokensState.data
                    if (tokens.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.LocalHospital,
                                title = "No Active Queue Tokens",
                                subtitle = "Patient tokens generated for your hospital appear here in token order."
                            )
                        }
                    } else {
                        items(tokens, key = { it.id }) { tok ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text("Token #${tok.tokenNumber} • ${tok.patientName}", style = MaterialTheme.typography.titleMedium)
                                        Text("${tok.department} • Wait ~${tok.estimatedWaitMinutes}m", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(tok.status, BadgeTone.INFO)
                                }
                                if (tok.status != "COMPLETED" && tok.status != "CANCELLED") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { onUpdateToken(tok.id, "IN_CONSULTATION", 0) }) {
                                            Text("Call Next")
                                        }
                                        Button(onClick = { onUpdateToken(tok.id, "COMPLETED", 0) }) {
                                            Text("Complete")
                                        }
                                    }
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
fun PharmacyPortalScreen(
    currentUserId: String,
    pharmaciesState: UiState<List<PharmacyProfile>>,
    pharmacyRequestsState: UiState<List<PharmacyRequest>>,
    onSavePharmacy: (PharmacyProfile, String?) -> Unit,
    onUpdateRequestStatus: (String, String) -> Unit,
    onBack: () -> Unit
) {
    val myPharmacy = (pharmaciesState as? UiState.Success)?.data?.firstOrNull { it.ownerId == currentUserId }
    var name by remember(myPharmacy) { mutableStateOf(myPharmacy?.name ?: "") }
    var location by remember(myPharmacy) { mutableStateOf(myPharmacy?.location ?: "") }
    var hours by remember(myPharmacy) { mutableStateOf(myPharmacy?.operatingHours ?: "8:00 AM - 10:00 PM") }
    var phone by remember(myPharmacy) { mutableStateOf(myPharmacy?.phone ?: "") }
    var catalog by remember(myPharmacy) { mutableStateOf(myPharmacy?.catalogSummary ?: "") }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Pharmacy Admin Portal",
                subtitle = "Operating hours, availability verification & Rx orders",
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
                LifeCareCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Pharmacy Profile", style = MaterialTheme.typography.titleMedium)
                        StatusBadge(
                            text = if (myPharmacy?.verified == true) "Verified" else "Pending Review",
                            tone = if (myPharmacy?.verified == true) BadgeTone.SUCCESS else BadgeTone.WARNING,
                            showVerifiedIcon = myPharmacy?.verified == true
                        )
                    }
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Pharmacy Name") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("Location / Neighborhood") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = hours, onValueChange = { hours = it }, label = { Text("Operating Hours") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Contact Phone") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = catalog, onValueChange = { catalog = it }, label = { Text("Available Medicine Categories") }, modifier = Modifier.fillMaxWidth())
                    Button(
                        onClick = {
                            if (name.trim().isNotEmpty() && location.trim().isNotEmpty()) {
                                onSavePharmacy(
                                    PharmacyProfile(
                                        name = name.trim(),
                                        location = location.trim(),
                                        operatingHours = hours.trim().ifBlank { "8:00 AM - 10:00 PM" },
                                        phone = phone.trim(),
                                        catalogSummary = catalog.trim()
                                    ),
                                    myPharmacy?.id
                                )
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (myPharmacy == null) "Register Pharmacy" else "Update Pharmacy Profile")
                    }
                }
            }

            item { Text("Incoming Patient Inquiries & Orders", style = MaterialTheme.typography.titleLarge) }

            when (pharmacyRequestsState) {
                is UiState.Loading -> item { LoadingCard("Loading pharmacy orders...") }
                is UiState.Error -> item { SafetyNoticeBanner(pharmacyRequestsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val reqs = pharmacyRequestsState.data
                    if (reqs.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.LocalPharmacy,
                                title = "No Incoming Orders Yet",
                                subtitle = "Patient availability checks, prescription orders, and refill requests appear here."
                            )
                        }
                    } else {
                        items(reqs, key = { it.id }) { req ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text("${req.medicineQuery} • ${req.patientName}", style = MaterialTheme.typography.titleMedium)
                                        Text("Type: ${req.requestType}", style = MaterialTheme.typography.bodySmall)
                                        if (req.prescriptionNote.isNotBlank()) {
                                            Text("Note: ${req.prescriptionNote}", style = MaterialTheme.typography.bodySmall)
                                        }
                                    }
                                    StatusBadge(req.status, BadgeTone.INFO)
                                }
                                if (req.status != "FULFILLED" && req.status != "CANCELLED") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { onUpdateRequestStatus(req.id, "AVAILABLE_VERIFIED") }) {
                                            Text("In Stock")
                                        }
                                        OutlinedButton(onClick = { onUpdateRequestStatus(req.id, "OUT_OF_STOCK") }) {
                                            Text("Out of Stock")
                                        }
                                        Button(onClick = { onUpdateRequestStatus(req.id, "FULFILLED") }) {
                                            Text("Fulfilled")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AdminPortalScreen(
    isAdminUser: Boolean,
    doctorsState: UiState<List<DoctorProfile>>,
    hospitalsState: UiState<List<HospitalProfile>>,
    pharmaciesState: UiState<List<PharmacyProfile>>,
    adminUsersState: UiState<List<UserProfile>>?,
    adminSosState: UiState<List<EmergencyRequest>>?,
    onVerifyDoctor: (String, Boolean) -> Unit,
    onVerifyHospital: (String, Boolean) -> Unit,
    onVerifyPharmacy: (String, Boolean) -> Unit,
    onVerifyUser: (String, VerificationStatus) -> Unit,
    onSeedDemo: () -> Unit,
    onBack: () -> Unit
) {
    var activeTab by remember { mutableStateOf("PROVIDERS") }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Super Admin Oversight",
                subtitle = "Verify doctors, hospitals, pharmacies & monitor SOS",
                onBack = onBack
            )
        }
    ) { innerPadding ->
        if (!isAdminUser) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                EmptyStateCard(
                    icon = Icons.Rounded.AdminPanelSettings,
                    title = "Super Admin Access Required",
                    subtitle = "Only verified platform administrators can approve credentials or inspect platform-wide SOS monitoring."
                )
            }
            return@Scaffold
        }

        val doctors = (doctorsState as? UiState.Success)?.data.orEmpty()
        val hospitals = (hospitalsState as? UiState.Success)?.data.orEmpty()
        val pharmacies = (pharmaciesState as? UiState.Success)?.data.orEmpty()
        val users = (adminUsersState as? UiState.Success)?.data.orEmpty()
        val sosLogs = (adminSosState as? UiState.Success)?.data.orEmpty()

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("PROVIDERS" to "Providers", "USERS" to "Users (${users.size})", "SOS" to "SOS Monitor (${sosLogs.size})").forEach { (key, label) ->
                        FilterChip(selected = activeTab == key, onClick = { activeTab = key }, label = { Text(label) })
                    }
                }
            }

            if (BuildConfig.DEBUG) {
                item {
                    OutlinedButton(onClick = onSeedDemo, modifier = Modifier.fillMaxWidth()) {
                        Text("[DEBUG] Seed Labeled [DEMO] Ecosystem Records")
                    }
                }
            }

            when (activeTab) {
                "PROVIDERS" -> {
                    item { Text("Doctors (${doctors.size})", style = MaterialTheme.typography.titleLarge) }
                    items(doctors, key = { it.id }) { doc ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(doc.name, style = MaterialTheme.typography.titleMedium)
                                    Text("${doc.specialty} • ${doc.qualification}", style = MaterialTheme.typography.bodySmall)
                                }
                                Button(onClick = { onVerifyDoctor(doc.id, !doc.verified) }) {
                                    Text(if (doc.verified) "Revoke" else "Verify")
                                }
                            }
                        }
                    }
                    item { Text("Hospitals (${hospitals.size})", style = MaterialTheme.typography.titleLarge) }
                    items(hospitals, key = { it.id }) { hosp ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(hosp.name, style = MaterialTheme.typography.titleMedium)
                                    Text(hosp.location, style = MaterialTheme.typography.bodySmall)
                                }
                                Button(onClick = { onVerifyHospital(hosp.id, !hosp.verified) }) {
                                    Text(if (hosp.verified) "Revoke" else "Verify")
                                }
                            }
                        }
                    }
                    item { Text("Pharmacies (${pharmacies.size})", style = MaterialTheme.typography.titleLarge) }
                    items(pharmacies, key = { it.id }) { pharm ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(pharm.name, style = MaterialTheme.typography.titleMedium)
                                    Text(pharm.location, style = MaterialTheme.typography.bodySmall)
                                }
                                Button(onClick = { onVerifyPharmacy(pharm.id, !pharm.verified) }) {
                                    Text(if (pharm.verified) "Revoke" else "Verify")
                                }
                            }
                        }
                    }
                }
                "USERS" -> {
                    items(users, key = { it.id }) { u ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(u.displayName, style = MaterialTheme.typography.titleMedium)
                                    Text("${u.email} • ${u.role}", style = MaterialTheme.typography.bodySmall)
                                    StatusBadge(u.verificationStatus, BadgeTone.INFO)
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Button(onClick = { onVerifyUser(u.id, VerificationStatus.VERIFIED) }) {
                                        Text("Verify")
                                    }
                                    OutlinedButton(onClick = { onVerifyUser(u.id, VerificationStatus.REJECTED) }) {
                                        Text("Reject")
                                    }
                                }
                            }
                        }
                    }
                }
                "SOS" -> {
                    items(sosLogs, key = { it.id }) { sos ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(sos.userName, style = MaterialTheme.typography.titleMedium)
                                    Text("${sos.locationLabel} • Blood: ${sos.bloodGroup.ifBlank { "N/A" }}", style = MaterialTheme.typography.bodySmall)
                                }
                                StatusBadge(
                                    text = sos.status,
                                    tone = if (sos.status == "ACTIVE") BadgeTone.EMERGENCY else BadgeTone.SUCCESS
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
