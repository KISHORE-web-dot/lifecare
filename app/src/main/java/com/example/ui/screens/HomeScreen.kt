package com.example.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Bloodtype
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Elderly
import androidx.compose.material.icons.rounded.Emergency
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FolderShared
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material.icons.rounded.VideoCall
import androidx.compose.material.icons.rounded.Woman
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.core.UiState
import com.example.data.model.Appointment
import com.example.data.model.DoctorProfile
import com.example.data.model.HealthReading
import com.example.data.model.HospitalProfile
import com.example.data.model.MedicineItem
import com.example.data.model.NotificationItem
import com.example.data.model.PharmacyProfile
import com.example.data.model.UserProfile
import com.example.data.model.UserRole
import com.example.ui.components.BadgeTone
import com.example.ui.components.LifeCareCard
import com.example.ui.components.Routes
import com.example.ui.components.StatusBadge
import com.example.ui.theme.EmergencyRed
import com.example.ui.theme.HealthcareBlue
import com.example.ui.theme.HealthcareTeal
import com.example.ui.theme.SuccessGreen

data class HealthModuleTile(
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val tint: Color,
    val route: String
)

fun allFifteenModules(): List<HealthModuleTile> = listOf(
    HealthModuleTile("Medicine", "Reminders & stock", Icons.Rounded.Medication, HealthcareBlue, Routes.MOD_MEDICINES),
    HealthModuleTile("Doctors", "Book & consult", Icons.Rounded.CalendarMonth, HealthcareTeal, Routes.MOD_APPOINTMENTS),
    HealthModuleTile("Vitals", "BP, glucose & PDF", Icons.Rounded.Favorite, EmergencyRed, Routes.MOD_VITALS),
    HealthModuleTile("Mind Care", "Mood & breathing", Icons.Rounded.Psychology, Color(0xFF7C3AED), Routes.MOD_MENTAL_HEALTH),
    HealthModuleTile("SOS Help", "Emergency & ID", Icons.Rounded.Emergency, EmergencyRed, Routes.MOD_EMERGENCY_SOS),
    HealthModuleTile("AI Health", "Symptom & reports", Icons.Rounded.SmartToy, HealthcareBlue, Routes.MOD_AI_HEALTH),
    HealthModuleTile("Records", "Vault & sharing", Icons.Rounded.FolderShared, HealthcareTeal, Routes.MOD_RECORDS),
    HealthModuleTile("Blood Bank", "Donors & requests", Icons.Rounded.Bloodtype, Color(0xFFB91C1C), Routes.MOD_BLOOD_DONOR),
    HealthModuleTile("Rural Care", "Tamil/EN telecare", Icons.Rounded.VideoCall, SuccessGreen, Routes.MOD_RURAL_CARE),
    HealthModuleTile("Women Care", "Cycle & maternity", Icons.Rounded.Woman, Color(0xFFDB2777), Routes.MOD_WOMENS_HEALTH),
    HealthModuleTile("Elderly", "Large UI & alerts", Icons.Rounded.Elderly, Color(0xFFD97706), Routes.MOD_ELDERLY_CARE),
    HealthModuleTile("Queues", "Hospital tokens", Icons.Rounded.LocalHospital, HealthcareBlue, Routes.MOD_HOSPITAL_QUEUE),
    HealthModuleTile("Pharmacy", "Rx & stock check", Icons.Rounded.LocalPharmacy, SuccessGreen, Routes.MOD_PHARMACY),
    HealthModuleTile("Child Vax", "Immunizations", Icons.Rounded.ChildCare, HealthcareTeal, Routes.MOD_CHILD_VACCINE),
    HealthModuleTile("Cost Guide", "Indicative compare", Icons.Rounded.AccountBalanceWallet, Color(0xFF475569), Routes.MOD_COST_ESTIMATOR)
)

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    profile: UserProfile?,
    medicinesState: UiState<List<MedicineItem>>,
    appointmentsState: UiState<List<Appointment>>,
    readingsState: UiState<List<HealthReading>>,
    doctorsState: UiState<List<DoctorProfile>>,
    hospitalsState: UiState<List<HospitalProfile>>,
    pharmaciesState: UiState<List<PharmacyProfile>>,
    notificationsState: UiState<List<NotificationItem>>,
    onNavigate: (String) -> Unit,
    onMarkMedicineTaken: (MedicineItem) -> Unit,
    onMarkNotificationRead: (String) -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var showNotifications by remember { mutableStateOf(false) }

    val notifications = (notificationsState as? UiState.Success)?.data.orEmpty()
    val unreadCount = notifications.count { !it.read }
    val medicines = (medicinesState as? UiState.Success)?.data.orEmpty()
    val appointments = (appointmentsState as? UiState.Success)?.data.orEmpty()
        .filter { it.status != "CANCELLED" && it.status != "COMPLETED" }
    val readings = (readingsState as? UiState.Success)?.data.orEmpty()
    val doctors = (doctorsState as? UiState.Success)?.data.orEmpty()
    val hospitals = (hospitalsState as? UiState.Success)?.data.orEmpty()
    val pharmacies = (pharmaciesState as? UiState.Success)?.data.orEmpty()

    val isTamil = profile?.preferredLanguage == "ta"
    val lowBandwidth = profile?.lowBandwidthMode == true
    val role = UserRole.fromRaw(profile?.role ?: UserRole.PATIENT.name)

    val modules = remember { allFifteenModules() }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // 1. Greeting + Profile & Notification Icons
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (isTamil) "வணக்கம், ${profile?.displayName ?: "LifeCare"}" else "Hello, ${profile?.displayName ?: "LifeCare"}",
                        style = MaterialTheme.typography.headlineMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        StatusBadge(text = role.label, tone = BadgeTone.TEAL)
                        if (lowBandwidth) {
                            StatusBadge(text = "Low-Bandwidth", tone = BadgeTone.INFO)
                        }
                    }
                }
                Row {
                    IconButton(
                        onClick = { showNotifications = true },
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .testTag("notifications_button")
                    ) {
                        BadgedBox(
                            badge = {
                                if (unreadCount > 0) {
                                    Badge { Text("$unreadCount") }
                                }
                            }
                        ) {
                            Icon(Icons.Rounded.Notifications, contentDescription = "Notifications")
                        }
                    }
                    IconButton(
                        onClick = { onNavigate(Routes.PROFILE) },
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .testTag("profile_shortcut_button")
                    ) {
                        Icon(Icons.Rounded.Person, contentDescription = "Profile and portals")
                    }
                }
            }
        }

        // Role Portal Banner for non-patient roles
        if (role != UserRole.PATIENT) {
            item {
                val portalRoute = when (role) {
                    UserRole.DOCTOR -> Routes.PORTAL_DOCTOR
                    UserRole.HOSPITAL_ADMIN -> Routes.PORTAL_HOSPITAL
                    UserRole.PHARMACY_ADMIN -> Routes.PORTAL_PHARMACY
                    UserRole.SUPER_ADMIN -> Routes.PORTAL_ADMIN
                    UserRole.BLOOD_DONOR -> Routes.MOD_BLOOD_DONOR
                    UserRole.CAREGIVER -> Routes.MOD_ELDERLY_CARE
                    UserRole.PATIENT -> Routes.HOME
                }
                LifeCareCard(containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("${role.label} Portal Active", style = MaterialTheme.typography.titleMedium)
                            Text("Open your dedicated management workspace", style = MaterialTheme.typography.bodySmall)
                        }
                        Button(onClick = { onNavigate(portalRoute) }) {
                            Text("Open Portal")
                        }
                    }
                }
            }
        }

        // 2. Hero Illustration (hidden in Low-Bandwidth Mode for speed)
        if (!lowBandwidth) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(132.dp)
                        .clip(RoundedCornerShape(22.dp))
                        .clickable { onNavigate(Routes.MOD_AI_HEALTH) }
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.img_hero_healthcare),
                        contentDescription = "LifeCare unified health banner",
                        modifier = Modifier.fillMaxSize(),
                        contentScale = ContentScale.Crop
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.horizontalGradient(
                                    listOf(HealthcareBlue.copy(alpha = 0.82f), Color.Transparent)
                                )
                            )
                            .padding(16.dp),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        Column(Modifier.fillMaxWidth(0.75f)) {
                            Text(
                                text = if (isTamil) "உங்கள் முழு நலத் துணை" else "Your Complete Care Hub",
                                style = MaterialTheme.typography.titleLarge,
                                color = Color.White
                            )
                            Text(
                                text = "Ask AI Health Companion or manage daily care",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color.White.copy(alpha = 0.92f)
                            )
                        }
                    }
                }
            }
        }

        // 3. Universal Search Bar (Doctors, Hospitals, Medicines)
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search doctors, hospitals, pharmacies, medicines...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("home_search_input")
            )
            if (searchQuery.trim().length >= 2) {
                val q = searchQuery.trim().lowercase()
                val matchedDocs = doctors.filter { it.name.lowercase().contains(q) || it.specialty.lowercase().contains(q) }
                val matchedHosps = hospitals.filter { it.name.lowercase().contains(q) || it.location.lowercase().contains(q) }
                val matchedMeds = medicines.filter { it.name.lowercase().contains(q) }
                val matchedPharms = pharmacies.filter { it.name.lowercase().contains(q) }

                Spacer(Modifier.height(8.dp))
                LifeCareCard {
                    Text("Search Results", style = MaterialTheme.typography.titleSmall)
                    if (matchedDocs.isEmpty() && matchedHosps.isEmpty() && matchedMeds.isEmpty() && matchedPharms.isEmpty()) {
                        Text("No matching doctors, hospitals, pharmacies, or medicines.", style = MaterialTheme.typography.bodySmall)
                    } else {
                        matchedDocs.take(3).forEach { doc ->
                            TextButton(onClick = { onNavigate(Routes.MOD_APPOINTMENTS) }) {
                                Text("Doctor: ${doc.name} (${doc.specialty})")
                            }
                        }
                        matchedHosps.take(3).forEach { h ->
                            TextButton(onClick = { onNavigate(Routes.MOD_HOSPITAL_QUEUE) }) {
                                Text("Hospital: ${h.name} • ${h.location}")
                            }
                        }
                        matchedPharms.take(3).forEach { p ->
                            TextButton(onClick = { onNavigate(Routes.MOD_PHARMACY) }) {
                                Text("Pharmacy: ${p.name} • ${p.location}")
                            }
                        }
                        matchedMeds.take(3).forEach { m ->
                            TextButton(onClick = { onNavigate(Routes.MOD_MEDICINES) }) {
                                Text("Medicine: ${m.name} (${m.dosage})")
                            }
                        }
                    }
                }
            }
        }

        // 4. Prominent Emergency SOS Button
        item {
            Button(
                onClick = { onNavigate(Routes.MOD_EMERGENCY_SOS) },
                colors = ButtonDefaults.buttonColors(containerColor = EmergencyRed),
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(60.dp)
                    .testTag("home_sos_button")
            ) {
                Icon(Icons.Rounded.Emergency, contentDescription = "Emergency SOS", tint = Color.White)
                Spacer(Modifier.width(10.dp))
                Column(horizontalAlignment = Alignment.Start) {
                    Text(
                        text = if (isTamil) "அவசர உதவி (SOS)" else "EMERGENCY SOS",
                        style = MaterialTheme.typography.titleMedium,
                        color = Color.White
                    )
                    Text(
                        text = "One-tap contacts alert, medical ID & nearby hospitals",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color.White.copy(alpha = 0.9f)
                    )
                }
            }
        }

        // 5. Upcoming Appointments + Today's Medicine Reminders + Health Summary
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                LifeCareCard(modifier = Modifier.weight(1f)) {
                    Text("Appointments", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                    if (appointments.isEmpty()) {
                        Text("No upcoming visits", style = MaterialTheme.typography.bodySmall)
                        TextButton(onClick = { onNavigate(Routes.MOD_APPOINTMENTS) }) { Text("Book Doctor") }
                    } else {
                        val next = appointments.first()
                        Text(next.doctorName, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("${next.slotLabel} • ${next.status}", style = MaterialTheme.typography.bodySmall)
                    }
                }
                LifeCareCard(modifier = Modifier.weight(1f)) {
                    Text("Health Vitals", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.secondary)
                    if (readings.isEmpty()) {
                        Text("No readings logged", style = MaterialTheme.typography.bodySmall)
                        TextButton(onClick = { onNavigate(Routes.MOD_VITALS) }) { Text("Log Vitals") }
                    } else {
                        val latest = readings.first()
                        val valText = if (latest.valueSecondary != null) {
                            "${latest.valuePrimary.toInt()}/${latest.valueSecondary.toInt()} ${latest.unit}"
                        } else {
                            "${latest.valuePrimary} ${latest.unit}"
                        }
                        Text(valText, style = MaterialTheme.typography.titleMedium)
                        Text(latest.metricType.replace("_", " "), style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        item {
            LifeCareCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Today's Medicine Reminders", style = MaterialTheme.typography.titleMedium)
                    TextButton(onClick = { onNavigate(Routes.MOD_MEDICINES) }) { Text("Manage") }
                }
                if (medicines.isEmpty()) {
                    Text(
                        "Add medicines to get daily reminders, adherence tracking & refill alerts.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    medicines.take(3).forEach { med ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text("${med.name} • ${med.dosage}", style = MaterialTheme.typography.titleSmall)
                                Text("${med.scheduleTime} • Stock: ${med.remainingQuantity}", style = MaterialTheme.typography.bodySmall)
                            }
                            if (med.lastStatus == "TAKEN") {
                                StatusBadge("Taken", BadgeTone.SUCCESS)
                            } else {
                                OutlinedButton(
                                    onClick = { onMarkMedicineTaken(med) },
                                    modifier = Modifier.minimumInteractiveComponentSize()
                                ) {
                                    Text("Take")
                                }
                            }
                        }
                    }
                }
            }
        }

        // 6. Quick Access Grid to ALL 15 Health Modules
        item {
            Text("All 15 Healthcare Modules", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                maxItemsInEachRow = 3
            ) {
                modules.forEach { tile ->
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .minimumInteractiveComponentSize()
                            .clip(RoundedCornerShape(18.dp))
                            .clickable { onNavigate(tile.route) }
                            .testTag("module_tile_${tile.route}"),
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surface,
                        tonalElevation = 1.dp,
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            MaterialTheme.colorScheme.outline.copy(alpha = 0.22f)
                        )
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(CircleShape)
                                    .background(tile.tint.copy(alpha = 0.14f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(tile.icon, contentDescription = tile.title, tint = tile.tint, modifier = Modifier.size(22.dp))
                            }
                            Text(
                                text = tile.title,
                                style = MaterialTheme.typography.titleSmall,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = tile.subtitle,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        // 7. Nearby Healthcare Services
        item {
            LifeCareCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Nearby Hospitals & Pharmacies", style = MaterialTheme.typography.titleMedium)
                    TextButton(onClick = { onNavigate(Routes.MOD_HOSPITAL_QUEUE) }) { Text("Queues") }
                }
                if (hospitals.isEmpty() && pharmacies.isEmpty()) {
                    Text(
                        "No registered clinics or pharmacies yet. Providers can register via Portals, or use Dev Demo Seeder in Profile.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    hospitals.take(2).forEach { h ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onNavigate(Routes.MOD_HOSPITAL_QUEUE) }
                                .padding(vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(h.name, style = MaterialTheme.typography.titleSmall)
                                Text("${h.location} • Est wait ~${h.activeQueueCount * h.avgConsultMinutes} min", style = MaterialTheme.typography.bodySmall)
                            }
                            StatusBadge(
                                text = if (h.verified) "Verified" else "Pending",
                                tone = if (h.verified) BadgeTone.SUCCESS else BadgeTone.WARNING,
                                showVerifiedIcon = h.verified
                            )
                        }
                    }
                    pharmacies.take(2).forEach { p ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onNavigate(Routes.MOD_PHARMACY) }
                                .padding(vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(p.name, style = MaterialTheme.typography.titleSmall)
                                Text("${p.location} • ${p.operatingHours}", style = MaterialTheme.typography.bodySmall)
                            }
                            StatusBadge(
                                text = if (p.verified) "Verified" else "Pending",
                                tone = if (p.verified) BadgeTone.SUCCESS else BadgeTone.WARNING,
                                showVerifiedIcon = p.verified
                            )
                        }
                    }
                }
            }
        }

        // 8. Recommended Wellness Content
        item {
            Text("Recommended Wellness Guides", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                val guides = listOf(
                    Triple("4-4-4-4 Box Breathing", "Lower acute stress in 2 minutes", Routes.MOD_MENTAL_HEALTH),
                    Triple("Rural Telecare (தமிழ்/EN)", "Consult doctors in your language", Routes.MOD_RURAL_CARE),
                    Triple("Child Immunization Guide", "Track milestone vaccines safely", Routes.MOD_CHILD_VACCINE)
                )
                items(guides) { (title, desc, route) ->
                    Surface(
                        modifier = Modifier
                            .width(230.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .clickable { onNavigate(route) },
                        color = MaterialTheme.colorScheme.surface,
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            MaterialTheme.colorScheme.outline.copy(alpha = 0.25f)
                        )
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            if (!lowBandwidth) {
                                Image(
                                    painter = painterResource(id = R.drawable.img_wellness_mind),
                                    contentDescription = title,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(84.dp)
                                        .clip(RoundedCornerShape(12.dp)),
                                    contentScale = ContentScale.Crop
                                )
                            }
                            Text(title, style = MaterialTheme.typography.titleSmall)
                            Text(desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }

    if (showNotifications) {
        ModalBottomSheet(onDismissRequest = { showNotifications = false }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Notifications", style = MaterialTheme.typography.titleLarge)
                if (notifications.isEmpty()) {
                    Text("You are all caught up.", style = MaterialTheme.typography.bodyMedium)
                } else {
                    notifications.take(10).forEach { notif ->
                        LifeCareCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(notif.title, style = MaterialTheme.typography.titleSmall)
                                    Text(notif.message, style = MaterialTheme.typography.bodySmall)
                                }
                                if (!notif.read) {
                                    TextButton(onClick = { onMarkNotificationRead(notif.id) }) {
                                        Text("Mark read")
                                    }
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(20.dp))
            }
        }
    }
}
