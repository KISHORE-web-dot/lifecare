package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bloodtype
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.FolderShared
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import com.example.data.model.BloodDonor
import com.example.data.model.BloodRequest
import com.example.data.model.MedicalRecord
import com.example.data.model.RecordCategory
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicalRecordsModuleScreen(
    recordsState: UiState<List<MedicalRecord>>,
    onAddRecord: (MedicalRecord) -> Unit,
    onUpdateSharing: (String, String, Boolean) -> Unit,
    onDeleteRecord: (String) -> Unit,
    onBack: () -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf<RecordCategory?>(null) }
    var showAddDialog by remember { mutableStateOf(false) }
    var shareTargetRecord by remember { mutableStateOf<MedicalRecord?>(null) }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Digital Medical Records",
                subtitle = "PDF, JPG, JPEG & PNG vault with access logs",
                onBack = onBack
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = { showAddDialog = true }) {
                Icon(Icons.Rounded.Add, contentDescription = "Add medical record")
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
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = { Text("Search records by title or summary") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.padding(4.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    FilterChip(
                        selected = selectedCategory == null,
                        onClick = { selectedCategory = null },
                        label = { Text("All") }
                    )
                    RecordCategory.entries.forEach { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat.label) }
                        )
                    }
                }
            }

            when (recordsState) {
                is UiState.Loading -> item { LoadingCard("Loading your records vault...") }
                is UiState.Error -> item { SafetyNoticeBanner(recordsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val q = searchQuery.trim().lowercase()
                    val filtered = recordsState.data.filter { rec ->
                        val catMatch = selectedCategory == null || rec.category == selectedCategory?.name
                        val qMatch = q.isEmpty() || rec.title.lowercase().contains(q) || rec.summary.lowercase().contains(q)
                        catMatch && qMatch
                    }

                    if (filtered.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.FolderShared,
                                title = "No Medical Records Yet",
                                subtitle = "Store prescriptions, lab reports, X-rays, discharge summaries, allergies & vaccinations.",
                                action = {
                                    Button(onClick = { showAddDialog = true }) {
                                        Text("Upload / Log Document")
                                    }
                                }
                            )
                        }
                    } else {
                        items(filtered, key = { it.id }) { rec ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(rec.title, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${RecordCategory.fromRaw(rec.category).label} • ${rec.fileFormat} • ${rec.recordDate}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    IconButton(onClick = { onDeleteRecord(rec.id) }) {
                                        Icon(Icons.Rounded.Delete, contentDescription = "Delete record")
                                    }
                                }
                                if (rec.summary.isNotBlank()) {
                                    Text(rec.summary, style = MaterialTheme.typography.bodySmall)
                                }
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    StatusBadge("Accesses: ${rec.accessCount}", BadgeTone.INFO)
                                    if (rec.sharedDoctorNames.isNotBlank()) {
                                        StatusBadge("Shared: ${rec.sharedDoctorNames}", BadgeTone.TEAL)
                                    } else {
                                        StatusBadge("Private", BadgeTone.SUCCESS)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = { shareTargetRecord = rec }) {
                                        Icon(Icons.Rounded.Share, contentDescription = null)
                                        Spacer(Modifier.width(6.dp))
                                        Text("Share with Doctor")
                                    }
                                    if (rec.sharedDoctorNames.isNotBlank()) {
                                        TextButton(onClick = { onUpdateSharing(rec.id, "", false) }) {
                                            Text("Revoke Access")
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

    if (showAddDialog) {
        AddMedicalRecordDialog(
            onDismiss = { showAddDialog = false },
            onConfirm = { rec ->
                onAddRecord(rec)
                showAddDialog = false
            }
        )
    }

    shareTargetRecord?.let { rec ->
        var doctorName by remember(rec) { mutableStateOf(rec.sharedDoctorNames) }
        AlertDialog(
            onDismissRequest = { shareTargetRecord = null },
            title = { Text("Share '${rec.title}'") },
            text = {
                OutlinedTextField(
                    value = doctorName,
                    onValueChange = { doctorName = it },
                    label = { Text("Authorized Doctor Name(s)") },
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        onUpdateSharing(rec.id, doctorName.trim(), true)
                        shareTargetRecord = null
                    }
                ) { Text("Update Sharing") }
            },
            dismissButton = { TextButton(onClick = { shareTargetRecord = null }) { Text("Cancel") } }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AddMedicalRecordDialog(
    onDismiss: () -> Unit,
    onConfirm: (MedicalRecord) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(RecordCategory.LAB_REPORT) }
    var fileFormat by remember { mutableStateOf("PDF") }
    var recordDate by remember { mutableStateOf("2026-12-01") }
    var summary by remember { mutableStateOf("") }
    var pickedLabel by remember { mutableStateOf("No file picked yet (optional)") }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            fileFormat = "JPG"
            pickedLabel = "Image selected via Android Photo Picker"
        }
    }
    val docPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            fileFormat = "PDF"
            pickedLabel = "Document selected via System Picker"
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add Medical Document") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Document Title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    RecordCategory.entries.forEach { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat.label) }
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = {
                            photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.PhotoLibrary, contentDescription = null)
                        Spacer(Modifier.width(4.dp))
                        Text("Pick Image")
                    }
                    OutlinedButton(
                        onClick = { docPicker.launch(arrayOf("application/pdf", "image/jpeg", "image/png")) },
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.UploadFile, contentDescription = null)
                        Spacer(Modifier.width(4.dp))
                        Text("Pick PDF")
                    }
                }
                Text(pickedLabel, style = MaterialTheme.typography.labelSmall)
                OutlinedTextField(
                    value = recordDate,
                    onValueChange = { recordDate = it },
                    label = { Text("Record Date (YYYY-MM-DD)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = summary,
                    onValueChange = { summary = it },
                    label = { Text("Notes / Key Findings") },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (title.trim().isNotEmpty()) {
                        onConfirm(
                            MedicalRecord(
                                title = title.trim(),
                                category = category.name,
                                fileFormat = fileFormat,
                                summary = summary.trim(),
                                recordDate = recordDate.trim()
                            )
                        )
                    }
                }
            ) { Text("Save Record") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BloodDonorModuleScreen(
    currentUserId: String,
    currentUserName: String,
    donorsState: UiState<List<BloodDonor>>,
    requestsState: UiState<List<BloodRequest>>,
    onSaveDonorProfile: (BloodDonor, String?) -> Unit,
    onCreateRequest: (BloodRequest) -> Unit,
    onConsentDonate: (String, String) -> Unit,
    onUpdateRequestStatus: (String, String) -> Unit,
    onBack: () -> Unit
) {
    var filterBloodGroup by remember { mutableStateOf("ALL") }
    var filterCity by remember { mutableStateOf("") }
    var showDonorDialog by remember { mutableStateOf(false) }
    var showRequestDialog by remember { mutableStateOf(false) }
    var consentTargetRequest by remember { mutableStateOf<BloodRequest?>(null) }

    val bloodGroups = listOf("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")
    val donors = (donorsState as? UiState.Success)?.data.orEmpty()
    val myDonorProfile = donors.firstOrNull { it.userId == currentUserId }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Blood Donor Finder",
                subtitle = "Consent-based donor network & blood bank requests",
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
                    text = "Donor Privacy Protected: Phone/email contacts are never exposed publicly. Donors only share contact instructions after explicitly consenting to a request."
                )
            }

            item {
                LifeCareCard {
                    Text("Medically Reviewed Eligibility & Actions", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "General eligibility: Age 18-65, weight >= 50 kg, healthy hemoglobin, no recent fever/infection, and >= 90 days since last whole-blood donation. Final screening is performed at the licensed blood bank.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { showDonorDialog = true }, modifier = Modifier.weight(1f)) {
                            Text(if (myDonorProfile == null) "Register as Donor" else "Update Donor Status")
                        }
                        OutlinedButton(onClick = { showRequestDialog = true }, modifier = Modifier.weight(1f)) {
                            Text("Create Blood Request")
                        }
                    }
                }
            }

            item {
                OutlinedTextField(
                    value = filterCity,
                    onValueChange = { filterCity = it },
                    label = { Text("Filter by city or location") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.padding(4.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    FilterChip(
                        selected = filterBloodGroup == "ALL",
                        onClick = { filterBloodGroup = "ALL" },
                        label = { Text("All Groups") }
                    )
                    bloodGroups.forEach { bg ->
                        FilterChip(
                            selected = filterBloodGroup == bg,
                            onClick = { filterBloodGroup = bg },
                            label = { Text(bg) }
                        )
                    }
                }
            }

            item { Text("Active Blood Requests", style = MaterialTheme.typography.titleLarge) }

            when (requestsState) {
                is UiState.Loading -> item { LoadingCard("Loading blood requests...") }
                is UiState.Error -> item { SafetyNoticeBanner(requestsState.message, isUrgent = true) }
                is UiState.Success -> {
                    val reqs = requestsState.data.filter {
                        (filterBloodGroup == "ALL" || it.bloodGroup == filterBloodGroup) &&
                            (filterCity.isBlank() || it.city.contains(filterCity.trim(), true))
                    }
                    if (reqs.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Bloodtype,
                                title = "No Matching Blood Requests",
                                subtitle = "Create an urgent or routine request if a patient needs blood support."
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
                                        Text("${req.bloodGroup} Needed • ${req.hospitalName}", style = MaterialTheme.typography.titleMedium)
                                        Text("${req.city} • Requested by ${req.requesterName}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(
                                        text = req.urgency,
                                        tone = if (req.urgency == "EMERGENCY") BadgeTone.EMERGENCY else BadgeTone.WARNING
                                    )
                                }
                                StatusBadge(
                                    text = req.status,
                                    tone = if (req.status == "DONOR_CONSENTED" || req.status == "FULFILLED") BadgeTone.SUCCESS else BadgeTone.INFO
                                )
                                if (req.status == "DONOR_CONSENTED" && req.consentedDonorContact.isNotBlank()) {
                                    SafetyNoticeBanner("Consented Donor Info: ${req.consentedDonorContact}")
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (req.status == "OPEN" && req.requesterId != currentUserId) {
                                        Button(onClick = { consentTargetRequest = req }) {
                                            Text("Consent & Help")
                                        }
                                    }
                                    if (req.requesterId == currentUserId && req.status != "FULFILLED" && req.status != "CANCELLED") {
                                        OutlinedButton(onClick = { onUpdateRequestStatus(req.id, "FULFILLED") }) {
                                            Text("Mark Fulfilled")
                                        }
                                        TextButton(onClick = { onUpdateRequestStatus(req.id, "CANCELLED") }) {
                                            Text("Cancel")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item { Text("Available Registered Donors", style = MaterialTheme.typography.titleLarge) }

            val filteredDonors = donors.filter { d ->
                (filterBloodGroup == "ALL" || d.bloodGroup == filterBloodGroup) &&
                    (filterCity.isBlank() || d.city.contains(filterCity.trim(), true))
            }
            if (filteredDonors.isEmpty()) {
                item {
                    EmptyStateCard(
                        icon = Icons.Rounded.Bloodtype,
                        title = "No Donors Matching Filter",
                        subtitle = "Volunteer donors can register above with their blood group and city."
                    )
                }
            } else {
                items(filteredDonors, key = { it.id }) { donor ->
                    LifeCareCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text("${donor.displayName} (${donor.bloodGroup})", style = MaterialTheme.typography.titleSmall)
                                Text("${donor.city} • Donations: ${donor.donationCount}", style = MaterialTheme.typography.bodySmall)
                            }
                            StatusBadge(
                                text = if (donor.available) "Available" else "Paused",
                                tone = if (donor.available) BadgeTone.SUCCESS else BadgeTone.WARNING
                            )
                        }
                    }
                }
            }
        }
    }

    if (showDonorDialog) {
        var bloodGroup by remember { mutableStateOf(myDonorProfile?.bloodGroup ?: "O+") }
        var city by remember { mutableStateOf(myDonorProfile?.city ?: "") }
        var available by remember { mutableStateOf(myDonorProfile?.available ?: true) }
        var eligibleConfirmed by remember { mutableStateOf(myDonorProfile?.eligibleConfirmed ?: false) }

        AlertDialog(
            onDismissRequest = { showDonorDialog = false },
            title = { Text("Blood Donor Registration") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        bloodGroups.forEach { bg ->
                            FilterChip(selected = bloodGroup == bg, onClick = { bloodGroup = bg }, label = { Text(bg) })
                        }
                    }
                    OutlinedTextField(
                        value = city,
                        onValueChange = { city = it },
                        label = { Text("City / District") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Currently available to donate", style = MaterialTheme.typography.bodySmall)
                        Switch(checked = available, onCheckedChange = { available = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = eligibleConfirmed, onCheckedChange = { eligibleConfirmed = it })
                        Text("I confirm I meet standard blood donor eligibility guidelines.", style = MaterialTheme.typography.bodySmall)
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (city.trim().isNotEmpty()) {
                            onSaveDonorProfile(
                                BloodDonor(
                                    displayName = currentUserName,
                                    bloodGroup = bloodGroup,
                                    city = city.trim(),
                                    available = available,
                                    donationCount = myDonorProfile?.donationCount ?: 0,
                                    eligibleConfirmed = eligibleConfirmed
                                ),
                                myDonorProfile?.id
                            )
                            showDonorDialog = false
                        }
                    }
                ) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { showDonorDialog = false }) { Text("Cancel") } }
        )
    }

    if (showRequestDialog) {
        var bloodGroup by remember { mutableStateOf("O+") }
        var city by remember { mutableStateOf("") }
        var hospital by remember { mutableStateOf("") }
        var urgency by remember { mutableStateOf("URGENT") }

        AlertDialog(
            onDismissRequest = { showRequestDialog = false },
            title = { Text("Create Blood Request") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        bloodGroups.forEach { bg ->
                            FilterChip(selected = bloodGroup == bg, onClick = { bloodGroup = bg }, label = { Text(bg) })
                        }
                    }
                    OutlinedTextField(
                        value = hospital,
                        onValueChange = { hospital = it },
                        label = { Text("Hospital / Blood Bank Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = city,
                        onValueChange = { city = it },
                        label = { Text("City") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("ROUTINE", "URGENT", "EMERGENCY").forEach { u ->
                            FilterChip(selected = urgency == u, onClick = { urgency = u }, label = { Text(u) })
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (city.trim().isNotEmpty() && hospital.trim().isNotEmpty()) {
                            onCreateRequest(
                                BloodRequest(
                                    requesterName = currentUserName,
                                    bloodGroup = bloodGroup,
                                    city = city.trim(),
                                    hospitalName = hospital.trim(),
                                    urgency = urgency
                                )
                            )
                            showRequestDialog = false
                        }
                    }
                ) { Text("Post Request") }
            },
            dismissButton = { TextButton(onClick = { showRequestDialog = false }) { Text("Cancel") } }
        )
    }

    consentTargetRequest?.let { req ->
        var contactNote by remember { mutableStateOf("Available at ${req.hospitalName} blood bank desk") }
        AlertDialog(
            onDismissRequest = { consentTargetRequest = null },
            title = { Text("Confirm Donor Consent") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("You are explicitly consenting to respond to ${req.requesterName}'s ${req.bloodGroup} blood request.")
                    OutlinedTextField(
                        value = contactNote,
                        onValueChange = { contactNote = it },
                        label = { Text("How should the requester contact you?") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (contactNote.trim().isNotEmpty()) {
                            onConsentDonate(req.id, contactNote.trim())
                            consentTargetRequest = null
                        }
                    }
                ) { Text("Share & Consent") }
            },
            dismissButton = { TextButton(onClick = { consentTargetRequest = null }) { Text("Cancel") } }
        )
    }
}
