package com.example.ui.screens

import android.content.Intent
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
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.core.UiState
import com.example.data.model.ChildProfile
import com.example.data.model.HealthcareExpense
import com.example.data.model.HospitalProfile
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge

private data class VaccineMilestone(
    val ageGroup: String,
    val vaccines: List<String>
)

private val standardImmunizationSchedule = listOf(
    VaccineMilestone("At Birth", listOf("BCG", "OPV-0", "HepB-1")),
    VaccineMilestone("6 Weeks", listOf("Pentavalent-1", "OPV-1", "Rotavirus-1", "PCV-1")),
    VaccineMilestone("10 Weeks", listOf("Pentavalent-2", "OPV-2", "Rotavirus-2")),
    VaccineMilestone("14 Weeks", listOf("Pentavalent-3", "OPV-3", "PCV-2", "IPV")),
    VaccineMilestone("9-12 Months", listOf("MR-1 / MMR-1", "JE-1")),
    VaccineMilestone("16-24 Months", listOf("DPT Booster-1", "MR-2", "OPV Booster"))
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChildVaccineModuleScreen(
    childrenState: UiState<List<ChildProfile>>,
    onAddChild: (ChildProfile) -> Unit,
    onUpdateVaccines: (String, String, String) -> Unit,
    onBookPediatrician: () -> Unit,
    onBack: () -> Unit
) {
    var showAddChildDialog by remember { mutableStateOf(false) }
    var certTargetChild by remember { mutableStateOf<ChildProfile?>(null) }

    val totalStandardCount = remember {
        standardImmunizationSchedule.sumOf { it.vaccines.size }
    }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Child Vaccination Tracker",
                subtitle = "Pediatric milestones, alerts & immunization records",
                onBack = onBack
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showAddChildDialog = true },
                modifier = Modifier.testTag("add_child_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Add child profile")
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
                SafetyNoticeBanner(
                    text = "Based on standard National Immunization Guidelines. Always confirm exact due dates and catch-up schedules with your pediatrician."
                )
            }

            item {
                OutlinedButton(
                    onClick = onBookPediatrician,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Book Pediatrician Appointment")
                }
            }

            when (childrenState) {
                is UiState.Loading -> item { LoadingCard("Loading child immunization profiles...") }
                is UiState.Error -> item { SafetyNoticeBanner(childrenState.message, isUrgent = true) }
                is UiState.Success -> {
                    val profiles = childrenState.data
                    if (profiles.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.ChildCare,
                                title = "No Child Profiles Yet",
                                subtitle = "Add your child's name and date of birth to track standard vaccination milestones.",
                                action = {
                                    Button(onClick = { showAddChildDialog = true }) {
                                        Text("Add Child Profile")
                                    }
                                }
                            )
                        }
                    } else {
                        items(profiles, key = { it.id }) { child ->
                            val completedSet = remember(child.completedVaccinesCsv) {
                                child.completedVaccinesCsv
                                    .split(",")
                                    .map { it.trim() }
                                    .filter { it.isNotEmpty() }
                                    .toSet()
                            }
                            val nextDueMilestone = standardImmunizationSchedule.firstOrNull { milestone ->
                                milestone.vaccines.any { it !in completedSet }
                            }

                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(child.childName, style = MaterialTheme.typography.titleLarge)
                                        Text(
                                            "DOB: ${child.dateOfBirth} • Region: ${child.countryCode}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    StatusBadge(
                                        text = "${completedSet.size}/$totalStandardCount Done",
                                        tone = if (completedSet.size >= totalStandardCount) BadgeTone.SUCCESS else BadgeTone.INFO
                                    )
                                }

                                if (nextDueMilestone != null) {
                                    SafetyNoticeBanner(
                                        text = "Upcoming / Due (${nextDueMilestone.ageGroup}): ${
                                            nextDueMilestone.vaccines.filter { it !in completedSet }.joinToString(", ")
                                        }"
                                    )
                                } else {
                                    StatusBadge("All tracked milestones completed", BadgeTone.SUCCESS)
                                }

                                standardImmunizationSchedule.forEach { milestone ->
                                    Text(
                                        text = milestone.ageGroup,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    FlowRow(
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        milestone.vaccines.forEach { vax ->
                                            val done = vax in completedSet
                                            FilterChip(
                                                selected = done,
                                                onClick = {
                                                    val updated = if (done) completedSet - vax else completedSet + vax
                                                    onUpdateVaccines(
                                                        child.id,
                                                        updated.joinToString(","),
                                                        child.certificateNotes
                                                    )
                                                },
                                                label = { Text(if (done) "✓ $vax" else vax) }
                                            )
                                        }
                                    }
                                }

                                if (child.certificateNotes.isNotBlank()) {
                                    Text(
                                        text = "Certificate Notes: ${child.certificateNotes}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }

                                OutlinedButton(onClick = { certTargetChild = child }) {
                                    Text("Attach / Update Certificate Note")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddChildDialog) {
        var name by remember { mutableStateOf("") }
        var dob by remember { mutableStateOf("2025-06-15") }
        var country by remember { mutableStateOf("IN") }

        AlertDialog(
            onDismissRequest = { showAddChildDialog = false },
            title = { Text("Add Child Immunization Profile") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        label = { Text("Child Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = dob,
                        onValueChange = { dob = it },
                        label = { Text("Date of Birth (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("IN" to "India (UIP)", "US" to "USA (CDC)", "UK" to "UK (NHS)").forEach { (code, label) ->
                            FilterChip(selected = country == code, onClick = { country = code }, label = { Text(label) })
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (name.trim().isNotEmpty()) {
                            onAddChild(
                                ChildProfile(
                                    childName = name.trim(),
                                    dateOfBirth = dob.trim().ifBlank { "2025-01-15" },
                                    countryCode = country
                                )
                            )
                            showAddChildDialog = false
                        }
                    }
                ) { Text("Save Profile") }
            },
            dismissButton = { TextButton(onClick = { showAddChildDialog = false }) { Text("Cancel") } }
        )
    }

    certTargetChild?.let { child ->
        var certNote by remember(child) { mutableStateOf(child.certificateNotes) }
        val photoPicker = rememberLauncherForActivityResult(
            contract = ActivityResultContracts.PickVisualMedia()
        ) { uri ->
            if (uri != null) {
                certNote = listOf(certNote, "Certificate image attached via Photo Picker")
                    .filter { it.isNotBlank() }
                    .joinToString(" • ")
            }
        }
        val docPicker = rememberLauncherForActivityResult(
            contract = ActivityResultContracts.OpenDocument()
        ) { uri ->
            if (uri != null) {
                certNote = listOf(certNote, "Certificate PDF attached via Document Picker")
                    .filter { it.isNotBlank() }
                    .joinToString(" • ")
            }
        }

        AlertDialog(
            onDismissRequest = { certTargetChild = null },
            title = { Text("Immunization Certificate (${child.childName})") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.PhotoLibrary, contentDescription = null)
                            Spacer(Modifier.width(4.dp))
                            Text("Photo")
                        }
                        OutlinedButton(
                            onClick = { docPicker.launch(arrayOf("application/pdf", "image/*")) },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.UploadFile, contentDescription = null)
                            Spacer(Modifier.width(4.dp))
                            Text("PDF")
                        }
                    }
                    OutlinedTextField(
                        value = certNote,
                        onValueChange = { certNote = it },
                        label = { Text("Clinic / Batch / Certificate Notes") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onUpdateVaccines(child.id, child.completedVaccinesCsv, certNote.trim())
                        certTargetChild = null
                    }
                ) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { certTargetChild = null }) { Text("Cancel") } }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CostEstimatorModuleScreen(
    hospitalsState: UiState<List<HospitalProfile>>,
    expensesState: UiState<List<HealthcareExpense>>,
    onAddExpense: (HealthcareExpense) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var selectedCategory by remember { mutableStateOf("CONSULTATION") }
    var insuranceProvider by remember { mutableStateOf("") }
    var showExpenseDialog by remember { mutableStateOf(false) }

    val hospitals = (hospitalsState as? UiState.Success)?.data.orEmpty()
    val expenses = (expensesState as? UiState.Success)?.data.orEmpty()
    val totalEstimated = expenses.sumOf { it.estimatedAmount }
    val totalActual = expenses.sumOf { it.actualAmount }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Healthcare Cost Estimator",
                subtitle = "Indicative comparison & expense tracking",
                onBack = onBack
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showExpenseDialog = true },
                modifier = Modifier.testTag("add_expense_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Log healthcare expense")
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
                SafetyNoticeBanner(text = stringResource(id = R.string.cost_estimate_disclaimer))
            }

            item {
                LifeCareCard {
                    Text("Compare Indicative Service Costs", style = MaterialTheme.typography.titleMedium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("CONSULTATION", "DIAGNOSTIC", "PROCEDURE", "PHARMACY").forEach { cat ->
                            FilterChip(
                                selected = selectedCategory == cat,
                                onClick = { selectedCategory = cat },
                                label = { Text(cat) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = insuranceProvider,
                        onValueChange = { insuranceProvider = it },
                        label = { Text("Insurance / Health Scheme (e.g., Star Health, Ayushman)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            item { Text("Hospital Cost Comparison (Indicative)", style = MaterialTheme.typography.titleLarge) }

            if (hospitals.isEmpty()) {
                item {
                    EmptyStateCard(
                        icon = Icons.Rounded.AccountBalanceWallet,
                        title = "No Hospital Estimates Registered",
                        subtitle = "Registered hospitals publish indicative consultation, diagnostic, and procedure ranges here."
                    )
                }
            } else {
                items(hospitals, key = { it.id }) { hosp ->
                    val amount = when (selectedCategory) {
                        "CONSULTATION" -> hosp.consultationEstimate
                        "DIAGNOSTIC" -> hosp.diagnosticEstimate
                        "PROCEDURE" -> hosp.procedureEstimate
                        else -> hosp.consultationEstimate * 0.8
                    }
                    LifeCareCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(hosp.name, style = MaterialTheme.typography.titleMedium)
                                Text(hosp.location, style = MaterialTheme.typography.bodySmall)
                                Text(
                                    text = "Indicative $selectedCategory range: ~₹${amount.toInt()}" +
                                        if (insuranceProvider.isNotBlank()) " (Verify coverage with ${insuranceProvider.trim()})" else "",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                            StatusBadge(
                                text = "Indicative",
                                tone = BadgeTone.INFO
                            )
                        }
                    }
                }
            }

            item {
                LifeCareCard(containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("Personal Expense Summary", style = MaterialTheme.typography.titleMedium)
                            Text("Estimated: ₹${totalEstimated.toInt()} • Actual: ₹${totalActual.toInt()}", style = MaterialTheme.typography.bodyMedium)
                        }
                        OutlinedButton(
                            onClick = {
                                val summaryText = buildString {
                                    appendLine("LifeCare Healthcare Expense Summary")
                                    appendLine("Total Estimated: ₹${totalEstimated.toInt()} | Total Actual: ₹${totalActual.toInt()}")
                                    expenses.forEach { e ->
                                        appendLine("• ${e.title} (${e.category}): Est ₹${e.estimatedAmount.toInt()}, Actual ₹${e.actualAmount.toInt()} @ ${e.hospitalName.ifBlank { "Clinic" }}")
                                    }
                                }
                                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                    type = "text/plain"
                                    putExtra(Intent.EXTRA_TEXT, summaryText)
                                }
                                context.startActivity(Intent.createChooser(sendIntent, "Export Cost Summary"))
                            }
                        ) {
                            Icon(Icons.Rounded.Share, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("Export")
                        }
                    }
                }
            }

            when (expensesState) {
                is UiState.Loading -> item { LoadingCard("Loading logged expenses...") }
                is UiState.Error -> item { SafetyNoticeBanner(expensesState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (expenses.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.AccountBalanceWallet,
                                title = "No Expenses Tracked Yet",
                                subtitle = "Log bills or indicative budgets to keep family healthcare spending organized."
                            )
                        }
                    } else {
                        items(expenses, key = { it.id }) { exp ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(exp.title, style = MaterialTheme.typography.titleSmall)
                                        Text("${exp.category} • ${exp.hospitalName.ifBlank { "Clinic" }}", style = MaterialTheme.typography.bodySmall)
                                        if (exp.insuranceProvider.isNotBlank()) {
                                            Text("Insurance: ${exp.insuranceProvider}", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text("Actual: ₹${exp.actualAmount.toInt()}", style = MaterialTheme.typography.titleSmall)
                                        Text("Est: ₹${exp.estimatedAmount.toInt()}", style = MaterialTheme.typography.labelSmall)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showExpenseDialog) {
        var title by remember { mutableStateOf("") }
        var category by remember { mutableStateOf(selectedCategory) }
        var est by remember { mutableStateOf("") }
        var actual by remember { mutableStateOf("") }
        var hospitalName by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showExpenseDialog = false },
            title = { Text("Log Healthcare Expense") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text("Service / Bill Title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("CONSULTATION", "DIAGNOSTIC", "PROCEDURE", "PHARMACY").forEach { cat ->
                            FilterChip(selected = category == cat, onClick = { category = cat }, label = { Text(cat) })
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = est,
                            onValueChange = { est = it.filter { ch -> ch.isDigit() || ch == '.' } },
                            label = { Text("Estimated ₹") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = actual,
                            onValueChange = { actual = it.filter { ch -> ch.isDigit() || ch == '.' } },
                            label = { Text("Actual ₹") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    OutlinedTextField(
                        value = hospitalName,
                        onValueChange = { hospitalName = it },
                        label = { Text("Hospital / Pharmacy Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (title.trim().isNotEmpty()) {
                            onAddExpense(
                                HealthcareExpense(
                                    title = title.trim(),
                                    category = category,
                                    estimatedAmount = est.toDoubleOrNull() ?: 0.0,
                                    actualAmount = actual.toDoubleOrNull() ?: 0.0,
                                    insuranceProvider = insuranceProvider.trim(),
                                    hospitalName = hospitalName.trim()
                                )
                            )
                            showExpenseDialog = false
                        }
                    }
                ) { Text("Save Expense") }
            },
            dismissButton = { TextButton(onClick = { showExpenseDialog = false }) { Text("Cancel") } }
        )
    }
}
