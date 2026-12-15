package com.example.data.model

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

enum class UserRole(val label: String, val subtitle: String) {
    PATIENT("Patient", "Personal health, medicines, bookings & AI care"),
    DOCTOR("Doctor", "Consultations, prescriptions & schedule"),
    HOSPITAL_ADMIN("Hospital Admin", "Queues, departments & cost estimates"),
    PHARMACY_ADMIN("Pharmacy Admin", "Medicine catalog, orders & refills"),
    BLOOD_DONOR("Blood Donor", "Voluntary donor network & emergency help"),
    CAREGIVER("Caregiver", "Monitor elderly & family health"),
    SUPER_ADMIN("Super Admin", "Platform verification & oversight");

    companion object {
        fun fromRaw(raw: String): UserRole =
            entries.firstOrNull { it.name == raw } ?: PATIENT
    }
}

enum class VerificationStatus(val label: String) {
    NONE("Standard"),
    PENDING("Pending Review"),
    VERIFIED("Verified"),
    REJECTED("Needs Attention");

    companion object {
        fun fromRaw(raw: String): VerificationStatus =
            entries.firstOrNull { it.name == raw } ?: NONE
    }
}

enum class HealthMetricType(val label: String, val unit: String, val normalHint: String) {
    BLOOD_PRESSURE("Blood Pressure", "mmHg", "Typical adult range ~120/80 mmHg"),
    BLOOD_GLUCOSE("Blood Glucose", "mg/dL", "Fasting reference ~70-99 mg/dL"),
    HEART_RATE("Heart Rate", "bpm", "Resting reference ~60-100 bpm"),
    WEIGHT("Weight", "kg", "Track with height for BMI"),
    TEMPERATURE("Temperature", "°C", "Typical ~36.5-37.3 °C"),
    SPO2("Oxygen (SpO₂)", "%", "Typical ~95-100%");

    companion object {
        fun fromRaw(raw: String): HealthMetricType =
            entries.firstOrNull { it.name == raw } ?: HEART_RATE
    }
}

enum class RecordCategory(val label: String) {
    PRESCRIPTION("Prescription"),
    LAB_REPORT("Lab Report"),
    XRAY_SCAN("X-Ray / Scan"),
    DISCHARGE_SUMMARY("Discharge Summary"),
    VACCINATION("Vaccination"),
    ALLERGY("Allergy Record");

    companion object {
        fun fromRaw(raw: String): RecordCategory =
            entries.firstOrNull { it.name == raw } ?: LAB_REPORT
    }
}

enum class ConsultationMode(val label: String) {
    ONLINE_VIDEO("Video Call"),
    ONLINE_AUDIO("Audio Call"),
    ONLINE_TEXT("Text Consult"),
    IN_PERSON("In-Person");

    companion object {
        fun fromRaw(raw: String): ConsultationMode =
            entries.firstOrNull { it.name == raw } ?: IN_PERSON
    }
}

@Keep
@IgnoreExtraProperties
data class UserProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = UserRole.PATIENT.name,
    val verificationStatus: String = VerificationStatus.NONE.name,
    val preferredLanguage: String = "en",
    val lowBandwidthMode: Boolean = false,
    val elderlyMode: Boolean = false,
    val consentAccepted: Boolean = false,
    val aiTrainingConsent: Boolean = false,
    val bloodGroup: String = "",
    val allergies: String = "",
    val emergencyNotes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class MedicineItem(
    @DocumentId val id: String = "",
    val userId: String = "",
    val name: String = "",
    val dosage: String = "",
    val frequency: String = "DAILY",
    val scheduleTime: String = "08:00 AM",
    val durationDays: Int = 30,
    val remainingQuantity: Int = 30,
    val lowStockThreshold: Int = 5,
    val lastStatus: String = "PENDING",
    val sharedWithCaregiver: Boolean = false,
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class HealthReading(
    @DocumentId val id: String = "",
    val userId: String = "",
    val metricType: String = HealthMetricType.HEART_RATE.name,
    val valuePrimary: Double = 0.0,
    val valueSecondary: Double? = null,
    val unit: String = "bpm",
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class MoodLog(
    @DocumentId val id: String = "",
    val userId: String = "",
    val moodScore: Int = 3,
    val moodLabel: String = "Balanced",
    val sleepHours: Double = 7.0,
    val stressLevel: Int = 4,
    val journalEntry: String = "",
    val breathingCompleted: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class MedicalRecord(
    @DocumentId val id: String = "",
    val userId: String = "",
    val title: String = "",
    val category: String = RecordCategory.LAB_REPORT.name,
    val fileFormat: String = "PDF",
    val summary: String = "",
    val recordDate: String = "",
    val sharedDoctorNames: String = "",
    val accessCount: Int = 0,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class EmergencyContact(
    @DocumentId val id: String = "",
    val userId: String = "",
    val name: String = "",
    val relation: String = "",
    val phone: String = "",
    val notifyOnSos: Boolean = true,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class CycleLog(
    @DocumentId val id: String = "",
    val userId: String = "",
    val startDate: String = "",
    val cycleLengthDays: Int = 28,
    val periodDays: Int = 5,
    val symptoms: String = "",
    val pregnancyWeek: Int = 0,
    val privateNote: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class ChildProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val childName: String = "",
    val dateOfBirth: String = "",
    val countryCode: String = "IN",
    val completedVaccinesCsv: String = "",
    val certificateNotes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class HealthcareExpense(
    @DocumentId val id: String = "",
    val userId: String = "",
    val title: String = "",
    val category: String = "CONSULTATION",
    val estimatedAmount: Double = 0.0,
    val actualAmount: Double = 0.0,
    val insuranceProvider: String = "",
    val hospitalName: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class AiMessage(
    @DocumentId val id: String = "",
    val userId: String = "",
    val sender: String = "USER",
    val text: String = "",
    val languageCode: String = "en",
    val flaggedUrgent: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class CaregiverLink(
    @DocumentId val id: String = "",
    val userId: String = "",
    val caregiverName: String = "",
    val caregiverEmail: String = "",
    val relationship: String = "",
    val elderlyName: String = "",
    val canViewMedications: Boolean = true,
    val canReceiveSos: Boolean = true,
    val wellnessStatus: String = "GOOD",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class DoctorProfile(
    @DocumentId val id: String = "",
    val ownerId: String = "",
    val name: String = "",
    val specialty: String = "",
    val location: String = "",
    val qualification: String = "",
    val experienceYears: Int = 0,
    val consultationFee: Double = 0.0,
    val languagesCsv: String = "English",
    val slotsCsv: String = "09:30 AM,11:00 AM,04:00 PM",
    val verified: Boolean = false,
    val telemedicineReady: Boolean = true,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class Appointment(
    @DocumentId val id: String = "",
    val patientId: String = "",
    val patientName: String = "",
    val doctorId: String = "",
    val doctorOwnerId: String = "",
    val doctorName: String = "",
    val specialty: String = "",
    val consultationMode: String = ConsultationMode.IN_PERSON.name,
    val slotLabel: String = "",
    val feeAmount: Double = 0.0,
    val status: String = "BOOKED",
    val prescriptionNotes: String = "",
    val languageCode: String = "en",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class HospitalProfile(
    @DocumentId val id: String = "",
    val ownerId: String = "",
    val name: String = "",
    val location: String = "",
    val departmentsCsv: String = "General Medicine,Cardiology,Pediatrics,Emergency",
    val currentTokenNumber: Int = 0,
    val activeQueueCount: Int = 0,
    val avgConsultMinutes: Int = 10,
    val consultationEstimate: Double = 500.0,
    val diagnosticEstimate: Double = 1200.0,
    val procedureEstimate: Double = 15000.0,
    val emergencyPhone: String = "",
    val verified: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class QueueToken(
    @DocumentId val id: String = "",
    val patientId: String = "",
    val patientName: String = "",
    val hospitalId: String = "",
    val hospitalOwnerId: String = "",
    val hospitalName: String = "",
    val department: String = "",
    val tokenNumber: Int = 1,
    val status: String = "WAITING",
    val estimatedWaitMinutes: Int = 10,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class PharmacyProfile(
    @DocumentId val id: String = "",
    val ownerId: String = "",
    val name: String = "",
    val location: String = "",
    val operatingHours: String = "",
    val phone: String = "",
    val catalogSummary: String = "",
    val verified: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class PharmacyRequest(
    @DocumentId val id: String = "",
    val patientId: String = "",
    val patientName: String = "",
    val pharmacyId: String = "",
    val pharmacyOwnerId: String = "",
    val pharmacyName: String = "",
    val medicineQuery: String = "",
    val requestType: String = "AVAILABILITY_CHECK",
    val status: String = "PENDING",
    val prescriptionNote: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class BloodDonor(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val bloodGroup: String = "O+",
    val city: String = "",
    val available: Boolean = true,
    val donationCount: Int = 0,
    val eligibleConfirmed: Boolean = false,
    val lastDonationNote: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class BloodRequest(
    @DocumentId val id: String = "",
    val requesterId: String = "",
    val requesterName: String = "",
    val bloodGroup: String = "O+",
    val city: String = "",
    val urgency: String = "URGENT",
    val hospitalName: String = "",
    val status: String = "OPEN",
    val consentedDonorId: String = "",
    val consentedDonorContact: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class EmergencyRequest(
    @DocumentId val id: String = "",
    val userId: String = "",
    val userName: String = "",
    val bloodGroup: String = "",
    val allergies: String = "",
    val locationLabel: String = "",
    val status: String = "ACTIVE",
    val notifiedContactsCount: Int = 0,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class NotificationItem(
    @DocumentId val id: String = "",
    val userId: String = "",
    val title: String = "",
    val message: String = "",
    val category: String = "GENERAL",
    val read: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)
