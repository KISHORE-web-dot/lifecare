package com.example.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import com.example.R
import com.example.core.attemptAutoSignIn
import com.example.core.onGoogleSignInClicked
import com.example.data.model.UserProfile
import com.example.data.model.UserRole
import com.example.ui.components.LifeCareCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.theme.HealthcareBlue
import com.example.ui.theme.HealthcareTeal

@Composable
fun AuthScreen(onAuthSuccess: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        attemptAutoSignIn(
            context = context,
            credentialManager = credentialManager,
            onAuthSuccess = onAuthSuccess,
            onUnauthenticated = {},
            scope = scope
        )
    }

    Scaffold { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            HealthcareBlue.copy(alpha = 0.12f),
                            MaterialTheme.colorScheme.background,
                            HealthcareTeal.copy(alpha = 0.08f)
                        )
                    )
                )
                .padding(innerPadding)
                .padding(20.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 520.dp)
                    .verticalScroll(rememberScrollState()),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = HealthcareBlue,
                    modifier = Modifier.size(72.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Rounded.HealthAndSafety,
                            contentDescription = "LifeCare emblem",
                            tint = Color.White,
                            modifier = Modifier.size(40.dp)
                        )
                    }
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "LifeCare",
                        style = MaterialTheme.typography.displaySmall,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Text(
                        text = "All-in-One Smart Healthcare Platform",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                Image(
                    painter = painterResource(id = R.drawable.img_hero_healthcare),
                    contentDescription = "LifeCare digital healthcare ecosystem banner",
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(170.dp)
                        .clip(RoundedCornerShape(22.dp)),
                    contentScale = ContentScale.Crop
                )

                LifeCareCard {
                    Text(
                        text = "Unified Care, Private by Design",
                        style = MaterialTheme.typography.titleMedium
                    )
                    AuthHighlightRow(Icons.Rounded.MedicalServices, "15 integrated health modules & tele-consultations")
                    AuthHighlightRow(Icons.Rounded.Shield, "Role-based portals for patients, doctors, hospitals & pharmacies")
                    AuthHighlightRow(Icons.Rounded.Lock, "Encrypted cloud sync with consent-gated sharing")
                }

                if (errorMessage != null) {
                    SafetyNoticeBanner(text = errorMessage!!, isUrgent = true)
                }

                Button(
                    onClick = {
                        errorMessage = null
                        isLoading = true
                        onGoogleSignInClicked(
                            context = context,
                            credentialManager = credentialManager,
                            onAuthSuccess = {
                                isLoading = false
                                onAuthSuccess()
                            },
                            onAuthError = { msg ->
                                isLoading = false
                                errorMessage = msg
                            },
                            scope = scope,
                            onAuthCancelled = { isLoading = false }
                        )
                    },
                    enabled = !isLoading,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp)
                        .testTag("google_sign_in_button"),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = HealthcareBlue)
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(22.dp),
                            color = Color.White,
                            strokeWidth = 2.5.dp
                        )
                    } else {
                        Text(
                            text = "Sign in with Google",
                            style = MaterialTheme.typography.titleMedium,
                            color = Color.White
                        )
                    }
                }

                Text(
                    text = "Protected by Google Identity & Firebase Security Rules",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun AuthHighlightRow(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.secondary,
            modifier = Modifier.size(20.dp)
        )
        Text(text = text, style = MaterialTheme.typography.bodyMedium)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(
    defaultName: String,
    defaultEmail: String,
    existingProfile: UserProfile?,
    onComplete: (
        displayName: String,
        phone: String,
        role: UserRole,
        language: String,
        lowBandwidth: Boolean,
        elderlyMode: Boolean,
        consentAccepted: Boolean,
        aiTrainingConsent: Boolean,
        bloodGroup: String,
        allergies: String,
        emergencyNotes: String
    ) -> Unit
) {
    var name by remember(existingProfile, defaultName) {
        mutableStateOf(existingProfile?.displayName?.ifBlank { defaultName } ?: defaultName)
    }
    var phone by remember(existingProfile) { mutableStateOf(existingProfile?.phone ?: "") }
    var selectedRole by remember(existingProfile) {
        mutableStateOf(
            existingProfile?.let { UserRole.fromRaw(it.role) } ?: UserRole.PATIENT
        )
    }
    var language by remember(existingProfile) {
        mutableStateOf(existingProfile?.preferredLanguage ?: "en")
    }
    var lowBandwidth by remember(existingProfile) {
        mutableStateOf(existingProfile?.lowBandwidthMode ?: false)
    }
    var elderlyMode by remember(existingProfile) {
        mutableStateOf(existingProfile?.elderlyMode ?: false)
    }
    var bloodGroup by remember(existingProfile) { mutableStateOf(existingProfile?.bloodGroup ?: "O+") }
    var allergies by remember(existingProfile) { mutableStateOf(existingProfile?.allergies ?: "") }
    var emergencyNotes by remember(existingProfile) { mutableStateOf(existingProfile?.emergencyNotes ?: "") }
    var consentAccepted by remember(existingProfile) {
        mutableStateOf(existingProfile?.consentAccepted ?: false)
    }
    var aiTrainingConsent by remember(existingProfile) {
        mutableStateOf(existingProfile?.aiTrainingConsent ?: false)
    }
    var validationError by remember { mutableStateOf<String?>(null) }

    val selectableRoles = listOf(
        UserRole.PATIENT,
        UserRole.DOCTOR,
        UserRole.HOSPITAL_ADMIN,
        UserRole.PHARMACY_ADMIN,
        UserRole.BLOOD_DONOR,
        UserRole.CAREGIVER
    )
    val bloodGroups = listOf("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")

    Scaffold { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "Welcome to LifeCare",
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Complete your profile and privacy preferences. Only essential details are collected for your chosen services.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            LifeCareCard {
                Text("1. Your Identity", style = MaterialTheme.typography.titleMedium)
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Full Name") },
                    singleLine = true,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("onboarding_name_input")
                )
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("Phone Number (optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Text(
                    text = "Signed in email: $defaultEmail",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            LifeCareCard {
                Text("2. Select Primary Role", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "Doctor, Hospital & Pharmacy roles enter verification review before appearing as verified.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    selectableRoles.forEach { role ->
                        FilterChip(
                            selected = selectedRole == role,
                            onClick = { selectedRole = role },
                            label = { Text(role.label) },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        )
                    }
                }
                Text(
                    text = selectedRole.subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            LifeCareCard {
                Text("3. Emergency Medical Profile & Accessibility", style = MaterialTheme.typography.titleMedium)
                Text("Blood Group", style = MaterialTheme.typography.labelLarge)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    bloodGroups.forEach { bg ->
                        FilterChip(
                            selected = bloodGroup == bg,
                            onClick = { bloodGroup = bg },
                            label = { Text(bg) }
                        )
                    }
                }
                OutlinedTextField(
                    value = allergies,
                    onValueChange = { allergies = it },
                    label = { Text("Known Allergies (e.g., Penicillin, Peanuts)") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = emergencyNotes,
                    onValueChange = { emergencyNotes = it },
                    label = { Text("Important Medical Conditions / Notes") },
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Preferred Language", style = MaterialTheme.typography.titleSmall)
                        Text("English & Tamil supported", style = MaterialTheme.typography.bodySmall)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = language == "en",
                            onClick = { language = "en" },
                            label = { Text("English") }
                        )
                        FilterChip(
                            selected = language == "ta",
                            onClick = { language = "ta" },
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
                        Text("Elderly Easy-Read Mode", style = MaterialTheme.typography.titleSmall)
                        Text("Larger typography & high-contrast buttons", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(checked = elderlyMode, onCheckedChange = { elderlyMode = it })
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Rural Low-Bandwidth Mode", style = MaterialTheme.typography.titleSmall)
                        Text("Compact text-first sync for slower connections", style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(checked = lowBandwidth, onCheckedChange = { lowBandwidth = it })
                }
            }

            LifeCareCard {
                Text("4. Health Data Consent", style = MaterialTheme.typography.titleMedium)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { consentAccepted = !consentAccepted }
                        .padding(vertical = 4.dp)
                ) {
                    Checkbox(
                        checked = consentAccepted,
                        onCheckedChange = { consentAccepted = it },
                        modifier = Modifier.testTag("consent_checkbox")
                    )
                    Text(
                        text = "I consent to LifeCare storing my health records securely for my care tools and sharing only when I authorize it.",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { aiTrainingConsent = !aiTrainingConsent }
                        .padding(vertical = 4.dp)
                ) {
                    Checkbox(
                        checked = aiTrainingConsent,
                        onCheckedChange = { aiTrainingConsent = it }
                    )
                    Text(
                        text = "Optional: Allow saving my AI assistant conversation history for continuity (never used for model training without explicit permission).",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }

            if (validationError != null) {
                SafetyNoticeBanner(text = validationError!!, isUrgent = true)
            }

            Button(
                onClick = {
                    if (name.trim().isEmpty()) {
                        validationError = "Please enter your full name."
                        return@Button
                    }
                    if (!consentAccepted) {
                        validationError = "Please accept health data consent to proceed."
                        return@Button
                    }
                    validationError = null
                    onComplete(
                        name.trim(),
                        phone.trim(),
                        selectedRole,
                        language,
                        lowBandwidth,
                        elderlyMode,
                        consentAccepted,
                        aiTrainingConsent,
                        bloodGroup,
                        allergies,
                        emergencyNotes
                    )
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("onboarding_continue_button"),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Rounded.CheckCircle, contentDescription = null)
                Spacer(Modifier.size(8.dp))
                Text("Save & Enter LifeCare", style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}
