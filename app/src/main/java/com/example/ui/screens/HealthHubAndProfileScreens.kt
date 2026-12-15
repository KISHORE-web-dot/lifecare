package com.example.ui.screens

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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import com.example.BuildConfig
import com.example.core.UiState
import com.example.core.signOutLifeCare
import com.example.data.model.HealthReading
import com.example.data.model.MedicineItem
import com.example.data.model.UserProfile
import com.example.data.model.UserRole
import com.example.data.model.VerificationStatus
import com.example.ui.components.BadgeTone
import com.example.ui.components.LifeCareCard
import com.example.ui.components.Routes
import com.example.ui.components.StatusBadge
import com.example.ui.theme.EmergencyRed

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HealthHubScreen(
    medicinesState: UiState<List<MedicineItem>>,
    readingsState: UiState<List<HealthReading>>,
    isAdminUser: Boolean,
    onNavigate: (String) -> Unit
) {
    val modules = remember { allFifteenModules() }
    val medsCount = (medicinesState as? UiState.Success)?.data?.size ?: 0
    val readingsCount = (readingsState as? UiState.Success)?.data?.size ?: 0

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("LifeCare Health Hub", style = MaterialTheme.typography.headlineMedium)
            Text(
                "All 15 clinical, wellness, family & hospital modules in one place",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            LifeCareCard(containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text("Active Medicines", style = MaterialTheme.typography.labelMedium)
                        Text("$medsCount tracked", style = MaterialTheme.typography.titleLarge)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Health Vitals Logs", style = MaterialTheme.typography.labelMedium)
                        Text("$readingsCount readings", style = MaterialTheme.typography.titleLarge)
                    }
                }
            }
        }

        item {
            Text("All 15 Modules", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.size(8.dp))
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
                            .testTag("hub_tile_${tile.route}"),
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surface,
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            MaterialTheme.colorScheme.outline.copy(alpha = 0.25f)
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
                                Icon(tile.icon, contentDescription = tile.title, tint = tile.tint)
                            }
                            Text(tile.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(tile.subtitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        }

        item {
            Text("Provider & Management Portals", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.size(8.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                PortalShortcutCard("Doctor Dashboard", "Manage verified profile, availability & Rx notes", Icons.Rounded.MedicalServices) {
                    onNavigate(Routes.PORTAL_DOCTOR)
                }
                PortalShortcutCard("Hospital Dashboard", "Manage live OPD queue tokens & cost estimates", Icons.Rounded.LocalHospital) {
                    onNavigate(Routes.PORTAL_HOSPITAL)
                }
                PortalShortcutCard("Pharmacy Dashboard", "Verify medicine stock inquiries & Rx refills", Icons.Rounded.LocalPharmacy) {
                    onNavigate(Routes.PORTAL_PHARMACY)
                }
                if (isAdminUser) {
                    PortalShortcutCard("Super Admin Oversight", "Approve doctor/hospital/pharmacy credentials & monitor SOS", Icons.Rounded.AdminPanelSettings) {
                        onNavigate(Routes.PORTAL_ADMIN)
                    }
                }
            }
        }
    }
}

@Composable
private fun PortalShortcutCard(
    title: String,
    subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick),
        color = MaterialTheme.colorScheme.surface,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(
    profile: UserProfile?,
    isAdminUser: Boolean,
    isDarkTheme: Boolean,
    onToggleDarkTheme: (Boolean) -> Unit,
    onUpdateAccessibility: (
        preferredLanguage: String?,
        lowBandwidthMode: Boolean?,
        elderlyMode: Boolean?,
        aiTrainingConsent: Boolean?,
        role: UserRole?
    ) -> Unit,
    onEditFullProfile: () -> Unit,
    onOpenPortal: (String) -> Unit,
    onSeedDemo: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }

    val role = UserRole.fromRaw(profile?.role ?: UserRole.PATIENT.name)
    val verStatus = VerificationStatus.fromRaw(profile?.verificationStatus ?: VerificationStatus.NONE.name)

    val selectableRoles = listOf(
        UserRole.PATIENT,
        UserRole.DOCTOR,
        UserRole.HOSPITAL_ADMIN,
        UserRole.PHARMACY_ADMIN,
        UserRole.BLOOD_DONOR,
        UserRole.CAREGIVER
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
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
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(52.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Rounded.Person, contentDescription = "User avatar", tint = MaterialTheme.colorScheme.primary)
                        }
                        Column {
                            Text(profile?.displayName ?: "LifeCare Member", style = MaterialTheme.typography.titleLarge)
                            Text(profile?.email ?: "", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    StatusBadge(
                        text = verStatus.label,
                        tone = when (verStatus) {
                            VerificationStatus.VERIFIED -> BadgeTone.SUCCESS
                            VerificationStatus.PENDING -> BadgeTone.WARNING
                            VerificationStatus.REJECTED -> BadgeTone.EMERGENCY
                            VerificationStatus.NONE -> BadgeTone.INFO
                        },
                        showVerifiedIcon = verStatus == VerificationStatus.VERIFIED
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatusBadge("Role: ${role.label}", BadgeTone.TEAL)
                    if (!profile?.bloodGroup.isNullOrBlank()) {
                        StatusBadge("Blood: ${profile?.bloodGroup}", BadgeTone.EMERGENCY)
                    }
                }
                if (!profile?.allergies.isNullOrBlank()) {
                    Text("Allergies: ${profile?.allergies}", style = MaterialTheme.typography.bodySmall)
                }
                OutlinedButton(onClick = onEditFullProfile) {
                    Icon(Icons.Rounded.Edit, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text("Edit Medical ID & Profile")
                }
            }
        }

        item {
            LifeCareCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.Badge, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                    Text("Role Switcher & Workspaces", style = MaterialTheme.typography.titleMedium)
                }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    selectableRoles.forEach { r ->
                        FilterChip(
                            selected = role == r,
                            onClick = { onUpdateAccessibility(null, null, null, null, r) },
                            label = { Text(r.label) }
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { onOpenPortal(Routes.PORTAL_DOCTOR) }, modifier = Modifier.weight(1f)) {
                        Text("Doctor")
                    }
                    OutlinedButton(onClick = { onOpenPortal(Routes.PORTAL_HOSPITAL) }, modifier = Modifier.weight(1f)) {
                        Text("Hospital")
                    }
                    OutlinedButton(onClick = { onOpenPortal(Routes.PORTAL_PHARMACY) }, modifier = Modifier.weight(1f)) {
                        Text("Pharmacy")
                    }
                }
                if (isAdminUser) {
                    Button(
                        onClick = { onOpenPortal(Routes.PORTAL_ADMIN) },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Rounded.AdminPanelSettings, contentDescription = null)
                        Spacer(Modifier.width(6.dp))
                        Text("Open Super Admin Portal")
                    }
                }
            }
        }

        item {
            LifeCareCard {
                Text("Accessibility, Theme & Language", style = MaterialTheme.typography.titleMedium)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Dark Appearance", style = MaterialTheme.typography.titleSmall)
                        Text("Low-glare palette for night comfort", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(checked = isDarkTheme, onCheckedChange = onToggleDarkTheme)
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Elderly Easy-Read Mode", style = MaterialTheme.typography.titleSmall)
                        Text("Larger typography & simplified contrast", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(
                        checked = profile?.elderlyMode == true,
                        onCheckedChange = { onUpdateAccessibility(null, null, it, null, null) }
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Rural Low-Bandwidth Mode", style = MaterialTheme.typography.titleSmall)
                        Text("Skip heavy banners for faster loading", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(
                        checked = profile?.lowBandwidthMode == true,
                        onCheckedChange = { onUpdateAccessibility(null, it, null, null, null) }
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Language / மொழி", style = MaterialTheme.typography.titleSmall)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = profile?.preferredLanguage != "ta",
                            onClick = { onUpdateAccessibility("en", null, null, null, null) },
                            label = { Text("English") }
                        )
                        FilterChip(
                            selected = profile?.preferredLanguage == "ta",
                            onClick = { onUpdateAccessibility("ta", null, null, null, null) },
                            label = { Text("தமிழ்") }
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("AI Conversation Continuity Consent", style = MaterialTheme.typography.titleSmall)
                        Text("Private health data is never used for training without consent", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(
                        checked = profile?.aiTrainingConsent == true,
                        onCheckedChange = { onUpdateAccessibility(null, null, null, it, null) }
                    )
                }
            }
        }

        if (BuildConfig.DEBUG) {
            item {
                LifeCareCard {
                    Text("Developer / QA Testing Utilities", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "Populate clearly labeled [DEMO] doctors, hospital, and pharmacy records to test booking, queues, and orders.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedButton(onClick = onSeedDemo, modifier = Modifier.fillMaxWidth()) {
                        Text("Seed Labeled [DEMO] Ecosystem Data")
                    }
                }
            }
        }

        item {
            Button(
                onClick = { signOutLifeCare(credentialManager, scope) },
                colors = ButtonDefaults.buttonColors(containerColor = EmergencyRed),
                modifier = Modifier
                    .fillMaxWidth()
                    .minimumInteractiveComponentSize()
                    .testTag("sign_out_button")
            ) {
                Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Sign Out")
            }
        }
    }
}
