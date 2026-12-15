package com.example.ui.screens

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Emergency
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.MyLocation
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.example.R
import com.example.core.UiState
import com.example.data.model.EmergencyContact
import com.example.data.model.EmergencyRequest
import com.example.data.model.HospitalProfile
import com.example.data.model.UserProfile
import com.example.ui.components.BadgeTone
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.LoadingCard
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge
import com.example.ui.theme.EmergencyRed
import com.google.android.gms.location.LocationServices

@SuppressLint("MissingPermission")
@Composable
fun EmergencySosModuleScreen(
    profile: UserProfile?,
    contactsState: UiState<List<EmergencyContact>>,
    sosRequestsState: UiState<List<EmergencyRequest>>,
    hospitalsState: UiState<List<HospitalProfile>>,
    onAddContact: (EmergencyContact) -> Unit,
    onDeleteContact: (String) -> Unit,
    onTriggerSos: (userName: String, bloodGroup: String, allergies: String, locationLabel: String, contactsCount: Int) -> Unit,
    onResolveSos: (String) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var showSosConfirm by remember { mutableStateOf(false) }
    var showAddContact by remember { mutableStateOf(false) }
    var locationLabel by remember { mutableStateOf("Location not fetched yet") }

    val contacts = (contactsState as? UiState.Success)?.data.orEmpty()
    val hospitals = (hospitalsState as? UiState.Success)?.data.orEmpty()

    val fetchCoarseLocation: () -> Unit = {
        val fused = LocationServices.getFusedLocationProviderClient(context)
        fused.lastLocation
            .addOnSuccessListener { loc ->
                locationLabel = if (loc != null) {
                    "Lat ${"%.4f".format(loc.latitude)}, Lon ${"%.4f".format(loc.longitude)}"
                } else {
                    "Location permission granted (waiting for GPS fix)"
                }
            }
            .addOnFailureListener {
                locationLabel = "Unable to acquire GPS fix right now"
            }
    }

    val locationPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            fetchCoarseLocation()
        } else {
            locationLabel = "Location permission declined by user"
        }
    }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "Emergency Healthcare & SOS",
                subtitle = "Medical ID, contacts & nearby emergency care",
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
                    text = stringResource(id = R.string.emergency_sos_disclaimer),
                    isUrgent = true
                )
            }

            // One-Tap Emergency SOS & Emergency Call
            item {
                LifeCareCard(containerColor = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.45f)) {
                    Button(
                        onClick = { showSosConfirm = true },
                        colors = ButtonDefaults.buttonColors(containerColor = EmergencyRed),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(62.dp)
                            .testTag("trigger_sos_confirm_button")
                    ) {
                        Icon(Icons.Rounded.Emergency, contentDescription = null, tint = Color.White)
                        Spacer(Modifier.width(8.dp))
                        Text("SEND EMERGENCY SOS ALERT", color = Color.White, style = MaterialTheme.typography.titleMedium)
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = {
                                val hasPerm = ContextCompat.checkSelfPermission(
                                    context,
                                    Manifest.permission.ACCESS_COARSE_LOCATION
                                ) == PackageManager.PERMISSION_GRANTED
                                if (hasPerm) {
                                    fetchCoarseLocation()
                                } else {
                                    locationPermLauncher.launch(Manifest.permission.ACCESS_COARSE_LOCATION)
                                }
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.MyLocation, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("Get Location")
                        }
                        Button(
                            onClick = {
                                val dialIntent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:112"))
                                context.startActivity(dialIntent)
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.Call, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("Dial 112 / Amb")
                        }
                    }
                    Text("Current location status: $locationLabel", style = MaterialTheme.typography.bodySmall)
                }
            }

            // Emergency Medical Profile
            item {
                LifeCareCard {
                    Text("Emergency Medical Profile", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatusBadge("Blood: ${profile?.bloodGroup?.ifBlank { "Not Set" } ?: "Not Set"}", BadgeTone.EMERGENCY)
                        StatusBadge("Allergies: ${profile?.allergies?.ifBlank { "None listed" } ?: "None"}", BadgeTone.WARNING)
                    }
                    if (!profile?.emergencyNotes.isNullOrBlank()) {
                        Text("Notes: ${profile?.emergencyNotes}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }

            // Emergency Contacts
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Authorized Emergency Contacts", style = MaterialTheme.typography.titleLarge)
                    TextButton(onClick = { showAddContact = true }) {
                        Icon(Icons.Rounded.Add, contentDescription = null)
                        Text("Add Contact")
                    }
                }
            }

            when (contactsState) {
                is UiState.Loading -> item { LoadingCard("Loading emergency contacts...") }
                is UiState.Error -> item { SafetyNoticeBanner(contactsState.message, isUrgent = true) }
                is UiState.Success -> {
                    if (contacts.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.Call,
                                title = "No Emergency Contacts",
                                subtitle = "Add trusted family or caregivers to notify during SOS."
                            )
                        }
                    } else {
                        items(contacts, key = { it.id }) { contact ->
                            LifeCareCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text("${contact.name} (${contact.relation})", style = MaterialTheme.typography.titleSmall)
                                        Text(contact.phone, style = MaterialTheme.typography.bodySmall)
                                    }
                                    Row {
                                        IconButton(
                                            onClick = {
                                                context.startActivity(
                                                    Intent(Intent.ACTION_DIAL, Uri.parse("tel:${contact.phone}"))
                                                )
                                            }
                                        ) {
                                            Icon(Icons.Rounded.Call, contentDescription = "Call ${contact.name}")
                                        }
                                        IconButton(onClick = { onDeleteContact(contact.id) }) {
                                            Icon(Icons.Rounded.Delete, contentDescription = "Delete contact")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Nearby Hospitals & Ambulance Info
            item { Text("Nearby Hospitals & Ambulance Desks", style = MaterialTheme.typography.titleLarge) }
            if (hospitals.isEmpty()) {
                item {
                    LifeCareCard {
                        Text("Emergency Ambulance Helplines: 108 / 112 / 911", style = MaterialTheme.typography.titleSmall)
                        Text("Registered local hospitals will appear here once added.", style = MaterialTheme.typography.bodySmall)
                    }
                }
            } else {
                items(hospitals.take(5), key = { it.id }) { h ->
                    LifeCareCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(h.name, style = MaterialTheme.typography.titleSmall)
                                Text(h.location, style = MaterialTheme.typography.bodySmall)
                            }
                            if (h.emergencyPhone.isNotBlank()) {
                                OutlinedButton(
                                    onClick = {
                                        context.startActivity(
                                            Intent(Intent.ACTION_DIAL, Uri.parse("tel:${h.emergencyPhone}"))
                                        )
                                    }
                                ) {
                                    Icon(Icons.Rounded.LocalHospital, contentDescription = null)
                                    Spacer(Modifier.width(4.dp))
                                    Text(h.emergencyPhone)
                                }
                            }
                        }
                    }
                }
            }

            // Active SOS History
            val sosList = (sosRequestsState as? UiState.Success)?.data.orEmpty()
            if (sosList.isNotEmpty()) {
                item { Text("Recent SOS Events", style = MaterialTheme.typography.titleLarge) }
                items(sosList.take(5), key = { it.id }) { sos ->
                    LifeCareCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text("SOS • ${sos.locationLabel}", style = MaterialTheme.typography.titleSmall)
                                Text("Notified ${sos.notifiedContactsCount} contact(s)", style = MaterialTheme.typography.bodySmall)
                            }
                            if (sos.status == "ACTIVE") {
                                OutlinedButton(onClick = { onResolveSos(sos.id) }) {
                                    Text("Resolve")
                                }
                            } else {
                                StatusBadge("Resolved", BadgeTone.SUCCESS)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSosConfirm) {
        AlertDialog(
            onDismissRequest = { showSosConfirm = false },
            title = { Text("Confirm Emergency SOS Sharing") },
            text = {
                Text(
                    "This will log an active SOS alert and share your location ($locationLabel), blood group (${profile?.bloodGroup ?: "N/A"}), and allergy info with ${contacts.size} authorized contact(s). For immediate life-threatening emergencies, also dial 112 / 108 / 911."
                )
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = EmergencyRed),
                    onClick = {
                        onTriggerSos(
                            profile?.displayName ?: "LifeCare Patient",
                            profile?.bloodGroup ?: "",
                            profile?.allergies ?: "",
                            locationLabel,
                            contacts.count { it.notifyOnSos }
                        )
                        showSosConfirm = false
                    }
                ) { Text("Confirm & Send SOS", color = Color.White) }
            },
            dismissButton = {
                TextButton(onClick = { showSosConfirm = false }) { Text("Cancel") }
            }
        )
    }

    if (showAddContact) {
        AddEmergencyContactDialog(
            onDismiss = { showAddContact = false },
            onConfirm = { c ->
                onAddContact(c)
                showAddContact = false
            }
        )
    }
}

@Composable
private fun AddEmergencyContactDialog(
    onDismiss: () -> Unit,
    onConfirm: (EmergencyContact) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var relation by remember { mutableStateOf("Family") }
    var phone by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add Emergency Contact") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Contact Name") },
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
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("Phone Number") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (name.trim().isNotEmpty() && phone.trim().length >= 3) {
                        onConfirm(EmergencyContact(name = name.trim(), relation = relation.trim(), phone = phone.trim()))
                    }
                }
            ) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}
