package com.example.ui.viewmodel

import com.example.core.UiState
import com.example.core.asUiStateFlow
import com.example.data.model.CaregiverLink
import com.example.data.model.ChildProfile
import com.example.data.model.CycleLog
import com.example.data.model.EmergencyContact
import com.example.data.model.EmergencyRequest
import com.example.data.model.HealthReading
import com.example.data.model.HealthcareExpense
import com.example.data.model.MedicalRecord
import com.example.data.model.MedicineItem
import com.example.data.model.MoodLog
import com.example.data.model.NotificationItem
import com.example.data.model.UserProfile
import com.example.data.model.UserRole
import com.example.data.repository.PatientCareRepository
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class MainViewModel(
    private val repo: PatientCareRepository,
    val currentUserId: String
) : ViewModel() {

    val userProfile: StateFlow<UiState<UserProfile?>> =
        repo.observeUserProfile(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load profile.")

    val medicines: StateFlow<UiState<List<MedicineItem>>> =
        repo.observeMedicines(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load medicines.")

    val healthReadings: StateFlow<UiState<List<HealthReading>>> =
        repo.observeHealthReadings(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load health readings.")

    val moodLogs: StateFlow<UiState<List<MoodLog>>> =
        repo.observeMoodLogs(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load mood journal.")

    val medicalRecords: StateFlow<UiState<List<MedicalRecord>>> =
        repo.observeMedicalRecords(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load medical records.")

    val emergencyContacts: StateFlow<UiState<List<EmergencyContact>>> =
        repo.observeEmergencyContacts(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load emergency contacts.")

    val mySosRequests: StateFlow<UiState<List<EmergencyRequest>>> =
        repo.observeMySosRequests(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load SOS alerts.")

    val cycleLogs: StateFlow<UiState<List<CycleLog>>> =
        repo.observeCycleLogs(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load cycle logs.")

    val children: StateFlow<UiState<List<ChildProfile>>> =
        repo.observeChildren(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load child profiles.")

    val expenses: StateFlow<UiState<List<HealthcareExpense>>> =
        repo.observeExpenses(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load expenses.")

    val caregiverLinks: StateFlow<UiState<List<CaregiverLink>>> =
        repo.observeCaregiverLinks(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load caregiver links.")

    val notifications: StateFlow<UiState<List<NotificationItem>>> =
        repo.observeNotifications(currentUserId)
            .asUiStateFlow(viewModelScope, "MainVM", "Unable to load notifications.")

    private val _statusMessage = MutableStateFlow<String?>(null)
    val statusMessage: StateFlow<String?> = _statusMessage.asStateFlow()

    fun clearStatusMessage() {
        _statusMessage.value = null
    }

    fun emitStatus(msg: String) {
        _statusMessage.value = msg
    }

    fun saveOnboardingProfile(
        displayName: String,
        email: String,
        phone: String,
        role: UserRole,
        preferredLanguage: String,
        lowBandwidthMode: Boolean,
        elderlyMode: Boolean,
        consentAccepted: Boolean,
        aiTrainingConsent: Boolean,
        bloodGroup: String,
        allergies: String,
        emergencyNotes: String,
        isNewProfile: Boolean
    ) {
        launchAction("Profile saved.") {
            repo.saveOnboardingProfile(
                displayName = displayName,
                email = email,
                phone = phone,
                role = role,
                preferredLanguage = preferredLanguage,
                lowBandwidthMode = lowBandwidthMode,
                elderlyMode = elderlyMode,
                consentAccepted = consentAccepted,
                aiTrainingConsent = aiTrainingConsent,
                bloodGroup = bloodGroup,
                allergies = allergies,
                emergencyNotes = emergencyNotes,
                isNewProfile = isNewProfile
            )
        }
    }

    fun updateAccessibility(
        preferredLanguage: String? = null,
        lowBandwidthMode: Boolean? = null,
        elderlyMode: Boolean? = null,
        aiTrainingConsent: Boolean? = null,
        role: UserRole? = null
    ) {
        launchAction("Preferences updated.") {
            repo.updateAccessibilityAndConsent(
                preferredLanguage = preferredLanguage,
                lowBandwidthMode = lowBandwidthMode,
                elderlyMode = elderlyMode,
                aiTrainingConsent = aiTrainingConsent,
                role = role
            )
        }
    }

    fun addMedicine(item: MedicineItem) {
        launchAction("Medicine reminder added.") {
            val res = repo.addMedicine(item)
            if (res.isSuccess && item.remainingQuantity <= item.lowStockThreshold) {
                repo.createNotification(
                    title = "Low Medicine Stock: ${item.name}",
                    message = "Only ${item.remainingQuantity} units remaining. Consider requesting a refill.",
                    category = "REFILL"
                )
            }
            res
        }
    }

    fun markMedicineStatus(item: MedicineItem, newStatus: String) {
        val nextQty = if (newStatus == "TAKEN" && item.remainingQuantity > 0) {
            item.remainingQuantity - 1
        } else {
            item.remainingQuantity
        }
        launchAction("Marked ${item.name} as $newStatus.") {
            val res = repo.updateMedicineDoseStatus(item.id, newStatus, nextQty)
            if (res.isSuccess && nextQty <= item.lowStockThreshold) {
                repo.createNotification(
                    title = "Refill Reminder: ${item.name}",
                    message = "$nextQty dose(s) remaining. Request a refill via Pharmacy Finder.",
                    category = "REFILL"
                )
            }
            res
        }
    }

    fun deleteMedicine(medicineId: String) {
        launchAction("Medicine removed.") { repo.deleteMedicine(medicineId) }
    }

    fun addHealthReading(reading: HealthReading) {
        launchAction("Health reading logged.") { repo.addHealthReading(reading) }
    }

    fun addMoodLog(log: MoodLog) {
        launchAction("Wellness check-in saved privately.") { repo.addMoodLog(log) }
    }

    fun addMedicalRecord(record: MedicalRecord) {
        launchAction("Medical record saved.") { repo.addMedicalRecord(record) }
    }

    fun updateRecordSharing(recordId: String, doctors: String, incrementAccess: Boolean = false) {
        launchAction(if (doctors.isBlank()) "Doctor access revoked." else "Sharing updated.") {
            repo.updateRecordSharing(recordId, doctors, incrementAccess)
        }
    }

    fun deleteMedicalRecord(recordId: String) {
        launchAction("Medical record deleted.") { repo.deleteMedicalRecord(recordId) }
    }

    fun addEmergencyContact(contact: EmergencyContact) {
        launchAction("Emergency contact saved.") { repo.addEmergencyContact(contact) }
    }

    fun deleteEmergencyContact(contactId: String) {
        launchAction("Emergency contact removed.") { repo.deleteEmergencyContact(contactId) }
    }

    fun triggerSos(
        userName: String,
        bloodGroup: String,
        allergies: String,
        locationLabel: String,
        contactsCount: Int
    ) {
        launchAction("Emergency SOS logged and contacts notified.") {
            val res = repo.triggerSosRequest(userName, bloodGroup, allergies, locationLabel, contactsCount)
            if (res.isSuccess) {
                repo.createNotification(
                    title = "Emergency SOS Triggered",
                    message = "Alert shared with $contactsCount authorized contact(s) from $locationLabel.",
                    category = "EMERGENCY"
                )
            }
            res
        }
    }

    fun resolveSos(sosId: String) {
        launchAction("SOS alert marked resolved.") { repo.resolveSosRequest(sosId) }
    }

    fun addCycleLog(cycle: CycleLog) {
        launchAction("Cycle log saved privately.") { repo.addCycleLog(cycle) }
    }

    fun addChildProfile(child: ChildProfile) {
        launchAction("Child immunization profile added.") { repo.addChildProfile(child) }
    }

    fun updateChildVaccines(childId: String, completedCsv: String, certNotes: String) {
        launchAction("Vaccination schedule updated.") {
            repo.updateChildVaccines(childId, completedCsv, certNotes)
        }
    }

    fun addExpense(expense: HealthcareExpense) {
        launchAction("Healthcare expense recorded.") { repo.addExpense(expense) }
    }

    fun addCaregiverLink(link: CaregiverLink) {
        launchAction("Caregiver access linked.") { repo.addCaregiverLink(link) }
    }

    fun updateCaregiverWellness(linkId: String, status: String) {
        launchAction("Daily wellness check-in updated: $status") {
            repo.updateCaregiverWellness(linkId, status)
        }
    }

    fun markNotificationRead(notificationId: String) {
        viewModelScope.launch {
            repo.markNotificationRead(notificationId)
        }
    }

    private fun launchAction(successMessage: String, block: suspend () -> Result<Unit>) {
        viewModelScope.launch {
            val result = block()
            _statusMessage.value = result.fold(
                onSuccess = { successMessage },
                onFailure = { it.localizedMessage ?: "Action failed. Please check your connection." }
            )
        }
    }
}
