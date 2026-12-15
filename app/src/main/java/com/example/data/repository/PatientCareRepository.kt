package com.example.data.repository

import com.example.core.OperationType
import com.example.core.handleFirestoreError
import com.example.data.model.AiMessage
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
import com.example.data.model.VerificationStatus
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class PatientCareRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth = Firebase.auth
) {
    private fun requireUid(): String =
        auth.currentUser?.uid ?: throw IllegalStateException("Google Sign-In is required.")

    private fun userDoc(uid: String) = db.collection("users").document(uid)

    fun observeUserProfile(userId: String): Flow<UserProfile?> = flow {
        if (userId.isBlank()) {
            emit(null)
            return@flow
        }
        emitAll(
            userDoc(userId).snapshots().map { snap ->
                if (snap.exists()) {
                    snap.toObject(UserProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                } else {
                    null
                }
            }
        )
    }

    suspend fun saveOnboardingProfile(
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
    ): Result<Unit> = runSafeWrite(OperationType.WRITE, "users/${auth.currentUser?.uid}") {
        val uid = requireUid()
        require(displayName.trim().isNotEmpty()) { "Display name is required." }
        val safeRole = if (role == UserRole.SUPER_ADMIN) UserRole.PATIENT else role
        val verification = when (safeRole) {
            UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN, UserRole.PHARMACY_ADMIN -> VerificationStatus.PENDING.name
            else -> VerificationStatus.NONE.name
        }
        val payload = mutableMapOf<String, Any>(
            "userId" to uid,
            "displayName" to displayName.trim().take(100),
            "email" to email.trim().take(120),
            "phone" to phone.trim().take(30),
            "role" to safeRole.name,
            "verificationStatus" to verification,
            "preferredLanguage" to preferredLanguage.ifBlank { "en" }.take(10),
            "lowBandwidthMode" to lowBandwidthMode,
            "elderlyMode" to elderlyMode,
            "consentAccepted" to consentAccepted,
            "aiTrainingConsent" to aiTrainingConsent,
            "bloodGroup" to bloodGroup.trim().take(10),
            "allergies" to allergies.trim().take(300),
            "emergencyNotes" to emergencyNotes.trim().take(300),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        if (isNewProfile) {
            payload["createdAt"] = FieldValue.serverTimestamp()
            userDoc(uid).set(payload).await()
        } else {
            payload.remove("userId")
            userDoc(uid).update(payload).await()
        }
    }

    suspend fun updateAccessibilityAndConsent(
        preferredLanguage: String? = null,
        lowBandwidthMode: Boolean? = null,
        elderlyMode: Boolean? = null,
        aiTrainingConsent: Boolean? = null,
        role: UserRole? = null
    ): Result<Unit> = runSafeWrite(OperationType.UPDATE, "users/${auth.currentUser?.uid}") {
        val uid = requireUid()
        val updates = mutableMapOf<String, Any>(
            "updatedAt" to FieldValue.serverTimestamp()
        )
        preferredLanguage?.let { updates["preferredLanguage"] = it.take(10) }
        lowBandwidthMode?.let { updates["lowBandwidthMode"] = it }
        elderlyMode?.let { updates["elderlyMode"] = it }
        aiTrainingConsent?.let { updates["aiTrainingConsent"] = it }
        if (role != null && role != UserRole.SUPER_ADMIN) {
            updates["role"] = role.name
            updates["verificationStatus"] = when (role) {
                UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN, UserRole.PHARMACY_ADMIN -> VerificationStatus.PENDING.name
                else -> VerificationStatus.NONE.name
            }
        }
        userDoc(uid).update(updates).await()
    }

    // Module 1: Medicines
    fun observeMedicines(userId: String): Flow<List<MedicineItem>> =
        userDoc(userId).collection("medicines")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(MedicineItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addMedicine(item: MedicineItem): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/medicines") {
            val uid = requireUid()
            require(item.name.trim().isNotEmpty()) { "Medicine name is required." }
            require(item.dosage.trim().isNotEmpty()) { "Dosage is required." }
            val payload = mapOf(
                "userId" to uid,
                "name" to item.name.trim().take(100),
                "dosage" to item.dosage.trim().take(60),
                "frequency" to item.frequency,
                "scheduleTime" to item.scheduleTime.trim().ifBlank { "08:00 AM" }.take(40),
                "durationDays" to item.durationDays.coerceIn(1, 3650),
                "remainingQuantity" to item.remainingQuantity.coerceIn(0, 10000),
                "lowStockThreshold" to item.lowStockThreshold.coerceIn(0, 500),
                "lastStatus" to "PENDING",
                "sharedWithCaregiver" to item.sharedWithCaregiver,
                "notes" to item.notes.trim().take(300),
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("medicines").document().set(payload).await()
        }

    suspend fun updateMedicineDoseStatus(
        medicineId: String,
        newStatus: String,
        newRemainingQuantity: Int
    ): Result<Unit> = runSafeWrite(OperationType.UPDATE, "users/${auth.currentUser?.uid}/medicines/$medicineId") {
        val uid = requireUid()
        require(medicineId.isNotBlank())
        userDoc(uid).collection("medicines").document(medicineId).update(
            mapOf(
                "lastStatus" to newStatus,
                "remainingQuantity" to newRemainingQuantity.coerceIn(0, 10000),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()
    }

    suspend fun deleteMedicine(medicineId: String): Result<Unit> =
        runSafeWrite(OperationType.DELETE, "users/${auth.currentUser?.uid}/medicines/$medicineId") {
            val uid = requireUid()
            userDoc(uid).collection("medicines").document(medicineId).delete().await()
        }

    // Module 3: Personal Health Tracker
    fun observeHealthReadings(userId: String): Flow<List<HealthReading>> =
        userDoc(userId).collection("health_readings")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(HealthReading::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addHealthReading(reading: HealthReading): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/health_readings") {
            val uid = requireUid()
            val payload = mutableMapOf<String, Any>(
                "userId" to uid,
                "metricType" to reading.metricType,
                "valuePrimary" to reading.valuePrimary.coerceIn(0.0, 1000.0),
                "unit" to reading.unit.trim().take(20),
                "notes" to reading.notes.trim().take(300),
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            reading.valueSecondary?.let {
                payload["valueSecondary"] = it.coerceIn(0.0, 500.0)
            }
            userDoc(uid).collection("health_readings").document().set(payload).await()
        }

    // Module 4: Mental Health Support
    fun observeMoodLogs(userId: String): Flow<List<MoodLog>> =
        userDoc(userId).collection("mood_logs")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(MoodLog::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addMoodLog(log: MoodLog): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/mood_logs") {
            val uid = requireUid()
            val payload = mapOf(
                "userId" to uid,
                "moodScore" to log.moodScore.coerceIn(1, 5),
                "moodLabel" to log.moodLabel.trim().ifBlank { "Balanced" }.take(40),
                "sleepHours" to log.sleepHours.coerceIn(0.0, 24.0),
                "stressLevel" to log.stressLevel.coerceIn(1, 10),
                "journalEntry" to log.journalEntry.trim().take(2000),
                "breathingCompleted" to log.breathingCompleted,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("mood_logs").document().set(payload).await()
        }

    // Module 7: Digital Medical Records
    fun observeMedicalRecords(userId: String): Flow<List<MedicalRecord>> =
        userDoc(userId).collection("medical_records")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(MedicalRecord::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addMedicalRecord(record: MedicalRecord): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/medical_records") {
            val uid = requireUid()
            require(record.title.trim().isNotEmpty()) { "Document title is required." }
            val payload = mapOf(
                "userId" to uid,
                "title" to record.title.trim().take(120),
                "category" to record.category,
                "fileFormat" to record.fileFormat,
                "summary" to record.summary.trim().take(1000),
                "recordDate" to record.recordDate.trim().ifBlank { "2026-12-01" }.take(40),
                "sharedDoctorNames" to record.sharedDoctorNames.trim().take(300),
                "accessCount" to 0,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("medical_records").document().set(payload).await()
        }

    suspend fun updateRecordSharing(recordId: String, sharedDoctorNames: String, incrementAccess: Boolean = false): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "users/${auth.currentUser?.uid}/medical_records/$recordId") {
            val uid = requireUid()
            val updates = mutableMapOf<String, Any>(
                "sharedDoctorNames" to sharedDoctorNames.trim().take(300),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            if (incrementAccess) {
                updates["accessCount"] = FieldValue.increment(1)
            }
            userDoc(uid).collection("medical_records").document(recordId).update(updates).await()
        }

    suspend fun deleteMedicalRecord(recordId: String): Result<Unit> =
        runSafeWrite(OperationType.DELETE, "users/${auth.currentUser?.uid}/medical_records/$recordId") {
            val uid = requireUid()
            userDoc(uid).collection("medical_records").document(recordId).delete().await()
        }

    // Module 5: Emergency Contacts & SOS
    fun observeEmergencyContacts(userId: String): Flow<List<EmergencyContact>> =
        userDoc(userId).collection("emergency_contacts")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(EmergencyContact::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addEmergencyContact(contact: EmergencyContact): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/emergency_contacts") {
            val uid = requireUid()
            require(contact.name.trim().isNotEmpty() && contact.phone.trim().length >= 3) {
                "Valid contact name and phone number are required."
            }
            val payload = mapOf(
                "userId" to uid,
                "name" to contact.name.trim().take(100),
                "relation" to contact.relation.trim().ifBlank { "Family" }.take(50),
                "phone" to contact.phone.trim().take(30),
                "notifyOnSos" to contact.notifyOnSos,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("emergency_contacts").document().set(payload).await()
        }

    suspend fun deleteEmergencyContact(contactId: String): Result<Unit> =
        runSafeWrite(OperationType.DELETE, "users/${auth.currentUser?.uid}/emergency_contacts/$contactId") {
            val uid = requireUid()
            userDoc(uid).collection("emergency_contacts").document(contactId).delete().await()
        }

    fun observeMySosRequests(userId: String): Flow<List<EmergencyRequest>> =
        db.collection("emergency_requests")
            .whereEqualTo("userId", userId)
            .snapshots()
            .map { snap ->
                snap.toObjects(EmergencyRequest::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    suspend fun triggerSosRequest(
        userName: String,
        bloodGroup: String,
        allergies: String,
        locationLabel: String,
        contactsCount: Int
    ): Result<Unit> = runSafeWrite(OperationType.CREATE, "emergency_requests") {
        val uid = requireUid()
        val payload = mapOf(
            "userId" to uid,
            "userName" to userName.trim().ifBlank { "LifeCare Patient" }.take(100),
            "bloodGroup" to bloodGroup.trim().take(10),
            "allergies" to allergies.trim().take(300),
            "locationLabel" to locationLabel.trim().ifBlank { "Location shared by user" }.take(200),
            "status" to "ACTIVE",
            "notifiedContactsCount" to contactsCount.coerceIn(0, 100),
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        db.collection("emergency_requests").document().set(payload).await()
    }

    suspend fun resolveSosRequest(sosId: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "emergency_requests/$sosId") {
            requireUid()
            db.collection("emergency_requests").document(sosId).update(
                mapOf(
                    "status" to "RESOLVED",
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    // Module 10: Women's Healthcare
    fun observeCycleLogs(userId: String): Flow<List<CycleLog>> =
        userDoc(userId).collection("cycles")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(CycleLog::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addCycleLog(cycle: CycleLog): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/cycles") {
            val uid = requireUid()
            val payload = mapOf(
                "userId" to uid,
                "startDate" to cycle.startDate.trim().ifBlank { "2026-12-01" }.take(40),
                "cycleLengthDays" to cycle.cycleLengthDays.coerceIn(15, 90),
                "periodDays" to cycle.periodDays.coerceIn(1, 20),
                "symptoms" to cycle.symptoms.trim().take(300),
                "pregnancyWeek" to cycle.pregnancyWeek.coerceIn(0, 45),
                "privateNote" to cycle.privateNote.trim().take(1000),
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("cycles").document().set(payload).await()
        }

    // Module 14: Child Vaccination Tracker
    fun observeChildren(userId: String): Flow<List<ChildProfile>> =
        userDoc(userId).collection("children")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(ChildProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addChildProfile(child: ChildProfile): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/children") {
            val uid = requireUid()
            require(child.childName.trim().isNotEmpty()) { "Child name is required." }
            val payload = mapOf(
                "userId" to uid,
                "childName" to child.childName.trim().take(80),
                "dateOfBirth" to child.dateOfBirth.trim().ifBlank { "2025-01-15" }.take(40),
                "countryCode" to child.countryCode.trim().ifBlank { "IN" }.take(10),
                "completedVaccinesCsv" to child.completedVaccinesCsv.trim().take(1000),
                "certificateNotes" to child.certificateNotes.trim().take(500),
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("children").document().set(payload).await()
        }

    suspend fun updateChildVaccines(childId: String, completedCsv: String, certNotes: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "users/${auth.currentUser?.uid}/children/$childId") {
            val uid = requireUid()
            userDoc(uid).collection("children").document(childId).update(
                mapOf(
                    "completedVaccinesCsv" to completedCsv.take(1000),
                    "certificateNotes" to certNotes.take(500),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    // Module 15: Healthcare Expenses
    fun observeExpenses(userId: String): Flow<List<HealthcareExpense>> =
        userDoc(userId).collection("expenses")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(HealthcareExpense::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addExpense(expense: HealthcareExpense): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/expenses") {
            val uid = requireUid()
            require(expense.title.trim().isNotEmpty()) { "Expense title is required." }
            val payload = mapOf(
                "userId" to uid,
                "title" to expense.title.trim().take(120),
                "category" to expense.category,
                "estimatedAmount" to expense.estimatedAmount.coerceIn(0.0, 10_000_000.0),
                "actualAmount" to expense.actualAmount.coerceIn(0.0, 10_000_000.0),
                "insuranceProvider" to expense.insuranceProvider.trim().take(100),
                "hospitalName" to expense.hospitalName.trim().take(120),
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("expenses").document().set(payload).await()
        }

    // Module 6: AI Conversation History (saved with user consent)
    fun observeAiMessages(userId: String): Flow<List<AiMessage>> =
        userDoc(userId).collection("ai_conversations")
            .orderBy("createdAt", Query.Direction.ASCENDING)
            .snapshots()
            .map { it.toObjects(AiMessage::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun saveAiMessage(sender: String, text: String, languageCode: String, flaggedUrgent: Boolean): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/ai_conversations") {
            val uid = requireUid()
            val payload = mapOf(
                "userId" to uid,
                "sender" to sender,
                "text" to text.trim().take(8000),
                "languageCode" to languageCode.take(10),
                "flaggedUrgent" to flaggedUrgent,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("ai_conversations").document().set(payload).await()
        }

    // Module 11: Elderly Care & Caregiver Links
    fun observeCaregiverLinks(userId: String): Flow<List<CaregiverLink>> =
        userDoc(userId).collection("caregiver_links")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .snapshots()
            .map { it.toObjects(CaregiverLink::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) }

    suspend fun addCaregiverLink(link: CaregiverLink): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "users/${auth.currentUser?.uid}/caregiver_links") {
            val uid = requireUid()
            require(link.caregiverName.trim().isNotEmpty() && link.elderlyName.trim().isNotEmpty()) {
                "Caregiver and elderly member names are required."
            }
            val payload = mapOf(
                "userId" to uid,
                "caregiverName" to link.caregiverName.trim().take(100),
                "caregiverEmail" to link.caregiverEmail.trim().take(120),
                "relationship" to link.relationship.trim().ifBlank { "Family" }.take(50),
                "elderlyName" to link.elderlyName.trim().take(100),
                "canViewMedications" to link.canViewMedications,
                "canReceiveSos" to link.canReceiveSos,
                "wellnessStatus" to link.wellnessStatus,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            userDoc(uid).collection("caregiver_links").document().set(payload).await()
        }

    suspend fun updateCaregiverWellness(linkId: String, status: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "users/${auth.currentUser?.uid}/caregiver_links/$linkId") {
            val uid = requireUid()
            userDoc(uid).collection("caregiver_links").document(linkId).update(
                mapOf(
                    "wellnessStatus" to status,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }

    // Notifications
    fun observeNotifications(userId: String): Flow<List<NotificationItem>> =
        db.collection("notifications")
            .whereEqualTo("userId", userId)
            .snapshots()
            .map { snap ->
                snap.toObjects(NotificationItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt?.seconds ?: 0L }
            }

    suspend fun createNotification(title: String, message: String, category: String): Result<Unit> =
        runSafeWrite(OperationType.CREATE, "notifications") {
            val uid = requireUid()
            val payload = mapOf(
                "userId" to uid,
                "title" to title.trim().take(120),
                "message" to message.trim().take(400),
                "category" to category.take(40),
                "read" to false,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            db.collection("notifications").document().set(payload).await()
        }

    suspend fun markNotificationRead(notificationId: String): Result<Unit> =
        runSafeWrite(OperationType.UPDATE, "notifications/$notificationId") {
            requireUid()
            db.collection("notifications").document(notificationId).update(
                mapOf("read" to true, "updatedAt" to FieldValue.serverTimestamp())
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
