package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.core.UiState
import com.example.core.asUiStateFlow
import com.example.data.model.Appointment
import com.example.data.model.BloodDonor
import com.example.data.model.BloodRequest
import com.example.data.model.DoctorProfile
import com.example.data.model.EmergencyRequest
import com.example.data.model.HospitalProfile
import com.example.data.model.PharmacyProfile
import com.example.data.model.PharmacyRequest
import com.example.data.model.QueueToken
import com.example.data.model.UserProfile
import com.example.data.model.VerificationStatus
import com.example.data.repository.EcosystemRepository
import com.example.data.repository.PatientCareRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class EcosystemViewModel(
    private val ecoRepo: EcosystemRepository,
    private val careRepo: PatientCareRepository,
    val currentUserId: String,
    val isAdminUser: Boolean
) : ViewModel() {

    val doctors: StateFlow<UiState<List<DoctorProfile>>> =
        ecoRepo.observeDoctors()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load doctors directory.")

    val patientAppointments: StateFlow<UiState<List<Appointment>>> =
        ecoRepo.observePatientAppointments(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load your appointments.")

    val doctorAppointments: StateFlow<UiState<List<Appointment>>> =
        ecoRepo.observeDoctorAppointments(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load doctor schedule.")

    val hospitals: StateFlow<UiState<List<HospitalProfile>>> =
        ecoRepo.observeHospitals()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load hospitals.")

    val patientQueueTokens: StateFlow<UiState<List<QueueToken>>> =
        ecoRepo.observePatientQueueTokens(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load queue tokens.")

    val hospitalQueueTokens: StateFlow<UiState<List<QueueToken>>> =
        ecoRepo.observeHospitalQueueTokens(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load hospital queue.")

    val pharmacies: StateFlow<UiState<List<PharmacyProfile>>> =
        ecoRepo.observePharmacies()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load pharmacies.")

    val patientPharmacyRequests: StateFlow<UiState<List<PharmacyRequest>>> =
        ecoRepo.observePatientPharmacyRequests(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load pharmacy requests.")

    val pharmacyOwnerRequests: StateFlow<UiState<List<PharmacyRequest>>> =
        ecoRepo.observePharmacyOwnerRequests(currentUserId)
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load incoming pharmacy orders.")

    val bloodDonors: StateFlow<UiState<List<BloodDonor>>> =
        ecoRepo.observeBloodDonors()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load blood donors.")

    val bloodRequests: StateFlow<UiState<List<BloodRequest>>> =
        ecoRepo.observeBloodRequests()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load blood requests.")

    val adminUsers: StateFlow<UiState<List<UserProfile>>>? = if (isAdminUser) {
        ecoRepo.observeAllUsersForAdmin()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load users list.")
    } else null

    val adminSosLogs: StateFlow<UiState<List<EmergencyRequest>>>? = if (isAdminUser) {
        ecoRepo.observeAllSosForAdmin()
            .asUiStateFlow(viewModelScope, "EcoVM", "Unable to load SOS monitoring.")
    } else null

    private val _statusMessage = MutableStateFlow<String?>(null)
    val statusMessage: StateFlow<String?> = _statusMessage.asStateFlow()

    fun clearStatusMessage() {
        _statusMessage.value = null
    }

    fun saveDoctorProfile(doctor: DoctorProfile, existingId: String?) {
        launchAction("Doctor profile submitted for verification.") {
            ecoRepo.registerOrUpdateDoctorProfile(doctor, existingId)
        }
    }

    fun bookAppointment(
        doctor: DoctorProfile,
        patientName: String,
        consultationMode: String,
        slotLabel: String,
        languageCode: String
    ) {
        launchAction("Appointment booked with ${doctor.name}.") {
            val res = ecoRepo.bookAppointment(doctor, patientName, consultationMode, slotLabel, languageCode)
            if (res.isSuccess) {
                careRepo.createNotification(
                    title = "Appointment Confirmed",
                    message = "$consultationMode with ${doctor.name} at $slotLabel.",
                    category = "APPOINTMENT"
                )
            }
            res
        }
    }

    fun rescheduleOrCancelAppointment(
        appointmentId: String,
        status: String,
        slotLabel: String,
        consultationMode: String
    ) {
        launchAction("Appointment $status.") {
            ecoRepo.patientUpdateAppointment(appointmentId, status, slotLabel, consultationMode)
        }
    }

    fun doctorUpdateAppointment(appointmentId: String, status: String, prescriptionNotes: String) {
        launchAction("Consultation updated ($status).") {
            ecoRepo.doctorUpdateAppointment(appointmentId, status, prescriptionNotes)
        }
    }

    fun saveHospitalProfile(hospital: HospitalProfile, existingId: String?) {
        launchAction("Hospital profile saved.") {
            ecoRepo.registerOrUpdateHospital(hospital, existingId)
        }
    }

    fun takeQueueToken(hospital: HospitalProfile, patientName: String, department: String) {
        launchAction("Queue token generated for ${hospital.name}.") {
            val res = ecoRepo.generateQueueToken(hospital, patientName, department)
            if (res.isSuccess) {
                careRepo.createNotification(
                    title = "Hospital Token Ready",
                    message = "Generated token at ${hospital.name} ($department).",
                    category = "QUEUE"
                )
            }
            res
        }
    }

    fun cancelQueueToken(tokenId: String) {
        launchAction("Queue token cancelled.") { ecoRepo.cancelQueueToken(tokenId) }
    }

    fun hospitalUpdateToken(tokenId: String, status: String, estimatedWaitMinutes: Int) {
        launchAction("Queue status updated to $status.") {
            ecoRepo.hospitalUpdateToken(tokenId, status, estimatedWaitMinutes)
        }
    }

    fun savePharmacyProfile(pharmacy: PharmacyProfile, existingId: String?) {
        launchAction("Pharmacy profile saved.") {
            ecoRepo.registerOrUpdatePharmacy(pharmacy, existingId)
        }
    }

    fun createPharmacyRequest(
        pharmacy: PharmacyProfile,
        patientName: String,
        medicineQuery: String,
        requestType: String,
        prescriptionNote: String
    ) {
        launchAction("Request sent to ${pharmacy.name} for pharmacist verification.") {
            ecoRepo.createPharmacyRequest(pharmacy, patientName, medicineQuery, requestType, prescriptionNote)
        }
    }

    fun updatePharmacyRequestStatus(requestId: String, status: String) {
        launchAction("Pharmacy request marked $status.") {
            ecoRepo.updatePharmacyRequestStatus(requestId, status)
        }
    }

    fun saveBloodDonor(donor: BloodDonor, existingId: String?) {
        launchAction("Blood donor profile saved.") {
            ecoRepo.saveBloodDonorProfile(donor, existingId)
        }
    }

    fun createBloodRequest(request: BloodRequest) {
        launchAction("Blood donation request published.") {
            ecoRepo.createBloodRequest(request)
        }
    }

    fun consentToDonate(requestId: String, contactNote: String) {
        launchAction("Consent confirmed. Contact note shared with requester.") {
            ecoRepo.consentToBloodRequest(requestId, contactNote)
        }
    }

    fun updateBloodRequestStatus(requestId: String, status: String) {
        launchAction("Blood request marked $status.") {
            ecoRepo.updateBloodRequestStatus(requestId, status)
        }
    }

    fun adminVerifyDoctor(doctorId: String, verified: Boolean) {
        launchAction(if (verified) "Doctor verified." else "Doctor verification revoked.") {
            ecoRepo.adminVerifyDoctor(doctorId, verified)
        }
    }

    fun adminVerifyHospital(hospitalId: String, verified: Boolean) {
        launchAction(if (verified) "Hospital verified." else "Hospital verification revoked.") {
            ecoRepo.adminVerifyHospital(hospitalId, verified)
        }
    }

    fun adminVerifyPharmacy(pharmacyId: String, verified: Boolean) {
        launchAction(if (verified) "Pharmacy verified." else "Pharmacy verification revoked.") {
            ecoRepo.adminVerifyPharmacy(pharmacyId, verified)
        }
    }

    fun adminVerifyUser(userId: String, status: VerificationStatus) {
        launchAction("User verification updated to ${status.label}.") {
            ecoRepo.adminUpdateUserVerification(userId, status)
        }
    }

    fun seedDemoEcosystem() {
        launchAction("Demo doctors, hospital, and pharmacy added (labeled [DEMO]).") {
            ecoRepo.seedDebugDemoEcosystem()
        }
    }

    private fun launchAction(successMessage: String, block: suspend () -> Result<Unit>) {
        viewModelScope.launch {
            val result = block()
            _statusMessage.value = result.fold(
                onSuccess = { successMessage },
                onFailure = { it.localizedMessage ?: "Action failed." }
            )
        }
    }
}
