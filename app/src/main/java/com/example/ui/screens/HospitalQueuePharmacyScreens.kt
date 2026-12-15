package com.example.ui.screens

import android.content.Intent
import android.net.Uri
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
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.core.UiState
import com.example.data.model.HospitalProfile
import com.example.data.model.PharmacyProfile
import com.example.data.model.PharmacyRequest
import com.example.data.model.QueueToken
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HospitalQueueModuleScreen(
    patientName: String,
    hospitalsState: UiState<List<HospitalProfile>>,
    tokensState: UiState<List<QueueToken>>,
    onTakeToken: (HospitalProfile, String, String) -> Unit,
    onCancelToken: (String) -> Unit,
    onBack: () -> Unit
) {
    var selectedHospital by remember { mutableStateOf<HospitalProfile?>(null) }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Hospital Queue Manager",
                subtitle = "Live digital tokens & actual queue wait estimates",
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
            item { Text("Your Active Queue Tokens", style = MaterialTheme.typography.titleLarge) }

            when (tokensState) {
                is UiState.Loading -> item { LoadingCard("Loading your tokens...") }
                is UiState.Error -> item { SafetyNoticeBanner(tokensState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (tokensState.data.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.LocalHospital,
                                title = "No Queue Tokens Generated",
                                subtitle = "Select a registered hospital below to generate a digital queue token."
                            )
                        }
                    } else {
                        items(tokensState.data, key = { it.id }) { tok ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text("Token #${tok.tokenNumber} • ${tok.hospitalName}", style = MaterialTheme.typography.titleMedium)
                                        Text("${tok.department} • Est wait: ~${tok.estimatedWaitMinutes} min", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(
                                        text = tok.status,
                                        tone = when (tok.status) {
                                            "IN_CONSULTATION", "COMPLETED" -> BadgeTone.SUCCESS
                                            "CANCELLED" -> BadgeTone.EMERGENCY
                                            else -> BadgeTone.INFO
                                        }
                                    )
                                }
                                if (tok.status == "WAITING") {
                                    OutlinedButton(onClick = { onCancelToken(tok.id) }) {
                                        Text("Cancel Token")
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item { Text("Registered Hospitals & Live Queues", style = MaterialTheme.typography.titleLarge) }

            when (hospitalsState) {
                is UiState.Loading -> item { LoadingCard("Loading hospitals...") }
                is UiState.Error -> item { SafetyNoticeBanner(hospitalsState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (hospitalsState.data.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.LocalHospital,
                                title = "No Hospitals Registered Yet",
                                subtitle = "Hospital admins can register via the Hospital Portal, or enable Demo Data in Profile."
                            )
                        }
                    } else {
                        items(hospitalsState.data, key = { it.id }) { hosp ->
                            val waitMins = hosp.activeQueueCount * hosp.avgConsultMinutes
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(hosp.name, style = MaterialTheme.typography.titleMedium)
                                        Text("${hosp.location} • Serving Token #${hosp.currentTokenNumber}", style = MaterialTheme.typography.bodySmall)
                                        Text("Waiting: ${hosp.activeQueueCount} patients • Est wait: ~$waitMins min", style = MaterialTheme.typography.bodySmall)
                                    }
                                    StatusBadge(
                                        text = if (hosp.verified) "Verified" else "Pending",
                                        tone = if (hosp.verified) BadgeTone.SUCCESS else BadgeTone.WARNING,
                                        showVerifiedIcon = hosp.verified
                                    )
                                }
                                Button(onClick = { selectedHospital = hosp }) {
                                    Text("Generate Queue Token")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    selectedHospital?.let { hosp ->
        val depts = remember(hosp.departmentsCsv) {
            hosp.departmentsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                .ifEmpty { listOf("General Medicine", "Emergency") }
        }
        var chosenDept by remember { mutableStateOf(depts.first()) }
        AlertDialog(
            onDismissRequest = { selectedHospital = null },
            title = { Text("Check In at ${hosp.name}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Select Department", style = MaterialTheme.typography.labelLarge)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        depts.forEach { d ->
                            FilterChip(selected = chosenDept == d, onClick = { chosenDept = d }, label = { Text(d) })
                        }
                    }
                    Text("Estimated wait based on ${hosp.activeQueueCount} queued patients: ~${hosp.activeQueueCount * hosp.avgConsultMinutes} minutes.", style = MaterialTheme.typography.bodySmall)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onTakeToken(hosp, patientName, chosenDept)
                        selectedHospital = null
                    }
                ) { Text("Get Token") }
            },
            dismissButton = { TextButton(onClick = { selectedHospital = null }) { Text("Cancel") } }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PharmacyFinderModuleScreen(
    patientName: String,
    pharmaciesState: UiState<List<PharmacyProfile>>,
    requestsState: UiState<List<PharmacyRequest>>,
    onCreateRequest: (PharmacyProfile, String, String, String, String) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var searchQuery by remember { mutableStateOf("") }
    var targetPharmacy by remember { mutableStateOf<PharmacyProfile?>(null) }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Pharmacy Finder",
                subtitle = "Verified hours, availability checks & Rx orders",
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
                    text = "LifeCare never displays unverified medicine stock as confirmed availability. Submit an inquiry below for pharmacist verification."
                )
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = { Text("Search pharmacies by name or location") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            when (pharmaciesState) {
                is UiState.Loading -> item { LoadingCard("Loading pharmacies...") }
                is UiState.Error -> item { SafetyNoticeBanner(pharmaciesState.message, isUrgent = true) }
                is UiState.Success -> {
                    val q = searchQuery.trim().lowercase()
                    val filtered = pharmaciesState.data.filter {
                        q.isEmpty() || it.name.lowercase().contains(q) || it.location.lowercase().contains(q)
                    }
                    if (filtered.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.LocalPharmacy,
                                title = "No Pharmacies Found",
                                subtitle = "Pharmacy administrators can register in the Pharmacy Portal."
                            )
                        }
                    } else {
                        items(filtered, key = { it.id }) { pharm ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(pharm.name, style = MaterialTheme.typography.titleMedium)
                                        Text("${pharm.location} • ${if (pharm.verified) "Verified Hours: ${pharm.operatingHours}" else "Hours (Pending Verification): ${pharm.operatingHours}"}", style = MaterialTheme.typography.bodySmall)
                                        if (pharm.catalogSummary.isNotBlank()) {
                                            Text(pharm.catalogSummary, style = MaterialTheme.typography.bodySmall)
                                        }
                                    }
                                    StatusBadge(
                                        text = if (pharm.verified) "Verified" else "Pending",
                                        tone = if (pharm.verified) BadgeTone.SUCCESS else BadgeTone.WARNING,
                                        showVerifiedIcon = pharm.verified
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(onClick = { targetPharmacy = pharm }) {
                                        Text("Check Stock / Order")
                                    }
                                    if (pharm.phone.isNotBlank()) {
                                        OutlinedButton(
                                            onClick = {
                                                context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${pharm.phone}")))
                                            }
                                        ) {
                                            Icon(Icons.Rounded.Call, contentDescription = null)
                                            Spacer(Modifier.width(4.dp))
                                            Text("Call")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item { Text("Your Medicine Inquiries & Orders", style = MaterialTheme.typography.titleLarge) }

            val reqs = (requestsState as? UiState.Success)?.data.orEmpty()
            if (reqs.isEmpty()) {
                item {
                    EmptyStateCard(
                        icon = Icons.Rounded.LocalPharmacy,
                        title = "No Requests Yet",
                        subtitle = "Medicine availability checks, prescription orders, and refill requests appear here."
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
                                Text("${req.medicineQuery} • ${req.pharmacyName}", style = MaterialTheme.typography.titleSmall)
                                Text("Type: ${req.requestType}", style = MaterialTheme.typography.bodySmall)
                            }
                            StatusBadge(
                                text = req.status,
                                tone = when (req.status) {
                                    "AVAILABLE_VERIFIED", "FULFILLED" -> BadgeTone.SUCCESS
                                    "OUT_OF_STOCK", "CANCELLED" -> BadgeTone.EMERGENCY
                                    else -> BadgeTone.WARNING
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    targetPharmacy?.let { pharm ->
        var query by remember { mutableStateOf("") }
        var reqType by remember { mutableStateOf("AVAILABILITY_CHECK") }
        var rxNote by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { targetPharmacy = null },
            title = { Text("Request to ${pharm.name}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = query,
                        onValueChange = { query = it },
                        label = { Text("Medicine Name(s) & Strength") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("AVAILABILITY_CHECK", "ORDER", "REFILL").forEach { t ->
                            FilterChip(selected = reqType == t, onClick = { reqType = t }, label = { Text(t.replace("_", " ")) })
                        }
                    }
                    OutlinedTextField(
                        value = rxNote,
                        onValueChange = { rxNote = it },
                        label = { Text("Prescription Reference / Doctor Note") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (query.trim().isNotEmpty()) {
                            onCreateRequest(pharm, patientName, query.trim(), reqType, rxNote.trim())
                            targetPharmacy = null
                        }
                    }
                ) { Text("Send Request") }
            },
            dismissButton = { TextButton(onClick = { targetPharmacy = null }) { Text("Cancel") } }
        )
    }
}
