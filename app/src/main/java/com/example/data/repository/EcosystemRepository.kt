package com.example.data.repository

import com.example.BuildConfig
import com.example.core.OperationType
import com.example.core.handleFirestoreError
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
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class EcosystemRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth = Firebase.auth
) {
    private fun requireUid(): String =
        auth.currentUser?.uid ?: throw IllegalStateException("Google Sign-In is required.")

    // --- Doctors & Appointments (Modules 2, 9 & Doctor Dashboard) ---
    fun observeDoctors(): Flow<List<DoctorProfile>> =
        db.collection("doctors").snapshots().map { snap ->
            snap.toObjects(DoctorProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                .sortedByDescending { it.verified }
        }

    fun observePatientAppointments(patientId: String): Flow<List<Appointment>> =
        db.collection("appointments")
            .whereEqualTo("patientId", patientId)
            .snapshots()
            .map { snap ->
                snap.toObjects(Appointment::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    fun observeDoctorAppointments(doctorOwnerId: String): Flow<List<Appointment>> =
        db.collection("appointments")
            .whereEqualTo("doctorOwnerId", doctorOwnerId)
            .snapshots()
            .map { snap ->
                snap.toObjects(Appointment::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    suspend fun registerOrUpdateDoctorProfile(doctor: DoctorProfile, existingId: String?): Result<Unit> =
        runSafeWrite(OperationType.WRITE, "doctors") {
            val uid = requireUid()
            require(doctor.name.trim().isNotEmpty() && doctor.specialty.trim().isNotEmpty()) {
                "Doctor name and specialty are required."
            }
            if (existingId.isNullOrBlank()) {
                val payload = mapOf(
                    "ownerId" to uid,
                    "name" to doctor.name.trim().take(100),
                    "specialty" to doctor.specialty.trim().take(80),
                    "location" to doctor.location.trim().ifBlank { "Telemedicine" }.take(120),
                    "qualification" to doctor.qualification.trim().ifBlank { "MBBS" }.take(120),
                    "experienceYears" to doctor.experienceYears.coerceIn(0, 80),
                    "consultationFee" to doctor.consultationFee.coerceIn(0.0, 100000.0),
                    "languagesCsv" to doctor.languagesCsv.trim().take(200),
                    "slotsCsv" to doctor.slotsCsv.trim().take(400),
                    "verified" to false,
                    "telemedicineReady" to doctor.telemedicineReady,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                db.collection("doctors").document().set(payload).await()
            } else {
                db.collection("doctors").document(existingId).update(
                    mapOf(
                        "name" to doctor.name.trim().take(100),
                        "specialty" to doctor.specialty.trim().take(80),
                        "location" to doctor.location.trim().take(120),
                        "qualification" to doctor.qualification.trim().take(120),
                        "experienceYears" to doctor.experienceYears.coerceIn(0, 80),
                        "consultationFee" to doctor.consultationFee.coerceIn(0.0, 100000.0),
                        "languagesCsv" to doctor.languagesCsv.trim().take(200),
                        "slotsCsv" to doctor.slotsCsv.trim().take(400),
                        "telemedicineReady" to doctor.telemedicineReady,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
        }

    suspend fun bookAppointment(
        doctor: DoctorProfile,
        patientName: String,
        consultationMode: String,
        slotLabel: String,
        languageCode: String
    ): Result<Unit> = runSafeWrite(OperationType.CREATE, "appointments") {
        val uid = requireUid()
        val payload = mapOf(
            "patientId" to uid,
            "patientName" to patientName.trim().ifBlank { "Patient" }.take(100),
            "doctorId" to doctor.id,
            "doctorOwnerId" to doctor.ownerId,
            "doctorName" to doctor.name,
            "specialty" to doctor.specialty,
            "consultationMode" to consultationMode,
            "slotLabel" to slotLabel.trim().ifBlank { "Next Available" }.take(80),
            "feeAmount" to doctor.consultationFee,
            "status" to "BOOKED",
            "languageCode" to languageCode.take(10),
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        db.collection("appointments").document().set(payload).await()
    }

    suspend fun patientUpdateAppointment(
        appointmentId: String,
        status: String,
        slotLabel: String,
        consultationMode: String
    ): Result<Unit> = runSafeWrite(OperationType.UPDATE, "appointments/$appointmentId") {
        requireUid()
        db.collection("appointments").document(appointmentId).update(
            mapOf(
                "status" to status,
                "slotLabel" to slotLabel.take(80),
                "consultationMode" to consultationMode,
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()
    }

    suspend fun doctorUpdateAppointment(
        appointmentId: String,
        status: String,
        prescriptionNotes: String
    ): Result<Unit> = runSafeWrite(OperationType.UPDATE, "appointments/$appointmentId") {
        requireUid()
        db.collection("appointments").document(appointmentId).update(
            mapOf(
                "status" to status,
                "prescriptionNotes" to prescriptionNotes.trim().take(1000),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()
    }

    // --- Hospitals & Queue Manager (Module 12, 15 & Hospital Dashboard) ---
    fun observeHospitals(): Flow<List<HospitalProfile>> =
        db.collection("hospitals").snapshots().map { snap ->
            snap.toObjects(HospitalProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                .sortedByDescending { it.verified }
        }

    fun observePatientQueueTokens(patientId: String): Flow<List<QueueToken>> =
        db.collection("queue_tokens")
            .whereEqualTo("patientId", patientId)
            .snapshots()
            .map { snap ->
                snap.toObjects(QueueToken::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    fun observeHospitalQueueTokens(hospitalOwnerId: String): Flow<List<QueueToken>> =
        db.collection("queue_tokens")
            .whereEqualTo("hospitalOwnerId", hospitalOwnerId)
            .snapshots()
            .map { snap ->
                snap.toObjects(QueueToken::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedBy { it.tokenNumber }
            }

    suspend fun registerOrUpdateHospital(hospital: HospitalProfile, existingId: String?): Result<Unit> =
        runSafeWrite(OperationType.WRITE, "hospitals") {
            val uid = requireUid()
            require(hospital.name.trim().isNotEmpty() && hospital.location.trim().isNotEmpty()) {
                "Hospital name and location are required."
            }
            if (existingId.isNullOrBlank()) {
                val payload = mapOf(
                    "ownerId" to uid,
                    "name" to hospital.name.trim().take(120),
                    "location" to hospital.location.trim().take(120),
                    "departmentsCsv" to hospital.departmentsCsv.trim().take(400),
                    "currentTokenNumber" to hospital.currentTokenNumber.coerceIn(0, 100000),
                    "activeQueueCount" to hospital.activeQueueCount.coerceIn(0, 10000),
                    "avgConsultMinutes" to hospital.avgConsultMinutes.coerceIn(1, 180),
                    "consultationEstimate" to hospital.consultationEstimate.coerceIn(0.0, 1_000_000.0),
                    "diagnosticEstimate" to hospital.diagnosticEstimate.coerceIn(0.0, 1_000_000.0),
                    "procedureEstimate" to hospital.procedureEstimate.coerceIn(0.0, 10_000_000.0),
                    "emergencyPhone" to hospital.emergencyPhone.trim().take(30),
                    "verified" to false,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                db.collection("hospitals").document().set(payload).await()
            } else {
                db.collection("hospitals").document(existingId).update(
                    mapOf(
                        "name" to hospital.name.trim().take(120),
                        "location" to hospital.location.trim().take(120),
                        "departmentsCsv" to hospital.departmentsCsv.trim().take(400),
                        "currentTokenNumber" to hospital.currentTokenNumber.coerceIn(0, 100000),
                        "activeQueueCount" to hospital.activeQueueCount.coerceIn(0, 10000),
                        "avgConsultMinutes" to hospital.avgConsultMinutes.coerceIn(1, 180),
                        "consultationEstimate" to hospital.consultationEstimate.coerceIn(0.0, 1_000_000.0),
                        "diagnosticEstimate" to hospital.diagnosticEstimate.coerceIn(0.0, 1_000_000.0),
                        "procedureEstimate" to hospital.procedureEstimate.coerceIn(0.0, 10_000_000.0),
                        "emergencyPhone" to hospital.emergencyPhone.trim().take(30),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
        }

    suspend fun generateQueueToken(
        hospital: HospitalProfile,
        patientName: String,
        department: String
    ): Result<Unit> = runSafeWrite(OperationType.CREATE, "queue_tokens") {
        val uid = requireUid()
        val nextToken = (hospital.currentTokenNumber + hospital.activeQueueCount + 1).coerceAtLeast(1)
        val estimatedWait = (hospital.activeQueueCount * hospital.avgConsultMinutes).coerceIn(0, 1440)
        val payload = mapOf(
            "patientId" to uid,
            "patientName" to patientName.trim().ifBlank { "Patient" }.take(100),
            "hospitalId" to hospital.id,
            "hospitalOwnerId" to hospital.ownerId,
            "hospitalName" to hospital.name,
            "department" to department.trim().ifBlank { "General Medicine" }.take(80),
            "tokenNumber" to nextToken,
            "status" to "WAITING",
            "estimatedWaitMinutes" to estimatedWait,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        db.collection("queue_tokens").document().set(payload).await()
    }

    suspend fun cancelQueueToken(tokenId: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "queue_tokens/$tokenId") {
            requireUid()
            db.collection("queue_tokens").document(tokenId).update(
                mapOf("status" to "CANCELLED", "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    suspend fun hospitalUpdateToken(tokenId: String, status: String, estimatedWaitMinutes: Int): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "queue_tokens/$tokenId") {
            requireUid()
            db.collection("queue_tokens").document(tokenId).update(
                mapOf(
                    "status" to status,
                    "estimatedWaitMinutes" to estimatedWaitMinutes.coerceIn(0, 1440),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    // --- Pharmacies & Requests (Module 13 & Pharmacy Dashboard) ---
    fun observePharmacies(): Flow<List<PharmacyProfile>> =
        db.collection("pharmacies").snapshots().map { snap ->
            snap.toObjects(PharmacyProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                .sortedByDescending { it.verified }
        }

    fun observePatientPharmacyRequests(patientId: String): Flow<List<PharmacyRequest>> =
        db.collection("pharmacy_requests")
            .whereEqualTo("patientId", patientId)
            .snapshots()
            .map { snap ->
                snap.toObjects(PharmacyRequest::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    fun observePharmacyOwnerRequests(pharmacyOwnerId: String): Flow<List<PharmacyRequest>> =
        db.collection("pharmacy_requests")
            .whereEqualTo("pharmacyOwnerId", pharmacyOwnerId)
            .snapshots()
            .map { snap ->
                snap.toObjects(PharmacyRequest::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    suspend fun registerOrUpdatePharmacy(pharmacy: PharmacyProfile, existingId: String?): Result<Unit> =
        runSafeWrite(OperationType.WRITE, "pharmacies") {
            val uid = requireUid()
            require(pharmacy.name.trim().isNotEmpty() && pharmacy.location.trim().isNotEmpty()) {
                "Pharmacy name and location are required."
            }
            if (existingId.isNullOrBlank()) {
                val payload = mapOf(
                    "ownerId" to uid,
                    "name" to pharmacy.name.trim().take(120),
                    "location" to pharmacy.location.trim().take(120),
                    "operatingHours" to pharmacy.operatingHours.trim().ifBlank { "8:00 AM - 10:00 PM" }.take(80),
                    "phone" to pharmacy.phone.trim().take(30),
                    "catalogSummary" to pharmacy.catalogSummary.trim().take(500),
                    "verified" to false,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                db.collection("pharmacies").document().set(payload).await()
            } else {
                db.collection("pharmacies").document(existingId).update(
                    mapOf(
                        "name" to pharmacy.name.trim().take(120),
                        "location" to pharmacy.location.trim().take(120),
                        "operatingHours" to pharmacy.operatingHours.trim().take(80),
                        "phone" to pharmacy.phone.trim().take(30),
                        "catalogSummary" to pharmacy.catalogSummary.trim().take(500),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
        }

    suspend fun createPharmacyRequest(
        pharmacy: PharmacyProfile,
        patientName: String,
        medicineQuery: String,
        requestType: String,
        prescriptionNote: String
    ): Result<Unit> = runSafeWrite(OperationType.CREATE, "pharmacy_requests") {
        val uid = requireUid()
        require(medicineQuery.trim().isNotEmpty()) { "Medicine name or inquiry is required." }
        val payload = mapOf(
            "patientId" to uid,
            "patientName" to patientName.trim().ifBlank { "Patient" }.take(100),
            "pharmacyId" to pharmacy.id,
            "pharmacyOwnerId" to pharmacy.ownerId,
            "pharmacyName" to pharmacy.name,
            "medicineQuery" to medicineQuery.trim().take(200),
            "requestType" to requestType,
            "status" to "PENDING",
            "prescriptionNote" to prescriptionNote.trim().take(400),
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        db.collection("pharmacy_requests").document().set(payload).await()
    }

    suspend fun updatePharmacyRequestStatus(requestId: String, status: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "pharmacy_requests/$requestId") {
            requireUid()
            db.collection("pharmacy_requests").document(requestId).update(
                mapOf("status" to status, "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    // --- Blood Donors & Requests (Module 8) ---
    fun observeBloodDonors(): Flow<List<BloodDonor>> =
        db.collection("blood_donors").snapshots().map { snap ->
            snap.toObjects(BloodDonor::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        }

    fun observeBloodRequests(): Flow<List<BloodRequest>> =
        db.collection("blood_requests").snapshots().map { snap ->
            snap.toObjects(BloodRequest::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                .sortedByDescending { it.createdAt?.seconds ?: 0L }
        }

    suspend fun saveBloodDonorProfile(donor: BloodDonor, existingId: String?): Result<Unit> =
        runSafeWrite(OperationType.WRITE, "blood_donors") {
            val uid = requireUid()
            require(donor.city.trim().isNotEmpty()) { "City is required for donor search." }
            if (existingId.isNullOrBlank()) {
                val payload = mapOf(
                    "userId" to uid,
                    "displayName" to donor.displayName.trim().ifBlank { "Volunteer Donor" }.take(100),
                    "bloodGroup" to donor.bloodGroup,
                    "city" to donor.city.trim().take(80),
                    "available" to donor.available,
                    "donationCount" to donor.donationCount.coerceIn(0, 500),
                    "eligibleConfirmed" to donor.eligibleConfirmed,
                    "lastDonationNote" to donor.lastDonationNote.trim().take(200),
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                db.collection("blood_donors").document().set(payload).await()
            } else {
                db.collection("blood_donors").document(existingId).update(
                    mapOf(
                        "displayName" to donor.displayName.trim().take(100),
                        "bloodGroup" to donor.bloodGroup,
                        "city" to donor.city.trim().take(80),
                        "available" to donor.available,
                        "donationCount" to donor.donationCount.coerceIn(0, 500),
                        "eligibleConfirmed" to donor.eligibleConfirmed,
                        "lastDonationNote" to donor.lastDonationNote.trim().take(200),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
        }

    suspend fun createBloodRequest(request: BloodRequest): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "blood_requests") {
            val uid = requireUid()
            require(request.city.trim().isNotEmpty() && request.hospitalName.trim().isNotEmpty()) {
                "City and hospital name are required."
            }
            val payload = mapOf(
                "requesterId" to uid,
                "requesterName" to request.requesterName.trim().ifBlank { "Requester" }.take(100),
                "bloodGroup" to request.bloodGroup,
                "city" to request.city.trim().take(80),
                "urgency" to request.urgency,
                "hospitalName" to request.hospitalName.trim().take(120),
                "status" to "OPEN",
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            db.collection("blood_requests").document().set(payload).await()
        }

    suspend fun consentToBloodRequest(requestId: String, donorContactNote: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "blood_requests/$requestId") {
            val uid = requireUid()
            require(donorContactNote.trim().isNotEmpty()) { "Please enter how the requester can reach you." }
            db.collection("blood_requests").document(requestId).update(
                mapOf(
                    "status" to "DONOR_CONSENTED",
                    "consentedDonorId" to uid,
                    "consentedDonorContact" to donorContactNote.trim().take(100),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    suspend fun updateBloodRequestStatus(requestId: String, status: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "blood_requests/$requestId") {
            requireUid()
            db.collection("blood_requests").document(requestId).update(
                mapOf("status" to status, "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    // --- Admin Oversight & Verification ---
    fun observeAllUsersForAdmin(): Flow<List<UserProfile>> =
        db.collection("users").snapshots().map { snap ->
            snap.toObjects(UserProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        }

    fun observeAllSosForAdmin(): Flow<List<EmergencyRequest>> =
        db.collection("emergency_requests").snapshots().map { snap ->
            snap.toObjects(EmergencyRequest::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                .sortedByDescending { it.createdAt?.seconds ?: 0L }
        }

    suspend fun adminVerifyDoctor(doctorId: String, verified: Boolean): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "doctors/$doctorId") {
            requireUid()
            db.collection("doctors").document(doctorId).update(
                mapOf("verified" to verified, "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    suspend fun adminVerifyHospital(hospitalId: String, verified: Boolean): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "hospitals/$hospitalId") {
            requireUid()
            db.collection("hospitals").document(hospitalId).update(
                mapOf("verified" to verified, "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    suspend fun adminVerifyPharmacy(pharmacyId: String, verified: Boolean): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "pharmacies/$pharmacyId") {
            requireUid()
            db.collection("pharmacies").document(pharmacyId).update(
                mapOf("verified" to verified, "updatedAt" to FieldValue.serverTimestamp())
            ).await()
        }

    suspend fun adminUpdateUserVerification(userId: String, status: VerificationStatus): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "users/$userId") {
            requireUid()
            db.collection("users").document(userId).update(
                mapOf(
                    "verificationStatus" to status.name,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    // Clearly labeled Development-Only Demo Data Seeder
    suspend fun seedDebugDemoEcosystem(): Result<Unit> = runSafeWrite(OperationType.CREATE, "demo_seed") {
        if (!BuildConfig.DEBUG) {
            throw IllegalStateException("Demo seeding is only enabled in debug builds.")
        }
        val uid = requireUid()
        db.collection("doctors").document("demo_doc_meera").set(
            mapOf(
                "ownerId" to uid,
                "name" to "[DEMO] Dr. Meera Sundaram",
                "specialty" to "General Medicine",
                "location" to "Chennai Rural Connect",
                "qualification" to "MBBS, MD (General Medicine)",
                "experienceYears" to 11,
                "consultationFee" to 350.0,
                "languagesCsv" to "Tamil, English",
                "slotsCsv" to "09:30 AM,11:30 AM,04:30 PM",
                "verified" to false,
                "telemedicineReady" to true,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()

        db.collection("doctors").document("demo_doc_arjun").set(
            mapOf(
                "ownerId" to uid,
                "name" to "[DEMO] Dr. Arjun Nair",
                "specialty" to "Pediatrics & Child Care",
                "location" to "Coimbatore Hub",
                "qualification" to "MBBS, DCH",
                "experienceYears" to 9,
                "consultationFee" to 450.0,
                "languagesCsv" to "English, Tamil",
                "slotsCsv" to "10:00 AM,02:00 PM,06:00 PM",
                "verified" to false,
                "telemedicineReady" to true,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()

        db.collection("hospitals").document("demo_hosp_city").set(
            mapOf(
                "ownerId" to uid,
                "name" to "[DEMO] LifeCare Community Hospital",
                "location" to "Anna Nagar, Chennai",
                "departmentsCsv" to "General Medicine,Cardiology,Pediatrics,Maternity,Emergency",
                "currentTokenNumber" to 14,
                "activeQueueCount" to 4,
                "avgConsultMinutes" to 8,
                "consultationEstimate" to 400.0,
                "diagnosticEstimate" to 1100.0,
                "procedureEstimate" to 12500.0,
                "emergencyPhone" to "108",
                "verified" to false,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()

        db.collection("pharmacies").document("demo_pharm_green").set(
            mapOf(
                "ownerId" to uid,
                "name" to "[DEMO] MedTrust 24x7 Pharmacy",
                "location" to "T. Nagar, Chennai",
                "operatingHours" to "Open 24 Hours (Demo)",
                "phone" to "044-0000-1111",
                "catalogSummary" to "Chronic care, pediatric syrups, inhalers, insulin (availability verified on request)",
                "verified" to false,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()
    }

    private suspend inline fun runSafeWrite(
        op: OperationType,
        path: String,
        crossinline block: suspend () -> Unit
    ): Result<Unit> {
        return try {
            block()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, op, path)
            Result.failure(e)
        }
    }
}
