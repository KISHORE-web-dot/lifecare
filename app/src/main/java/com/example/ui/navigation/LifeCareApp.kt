package com.example.ui.navigation

import android.app.Application
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.R
import com.example.core.UiState
import com.example.core.authStateFlow
import com.example.core.signOutLifeCare
import com.example.data.model.UserProfile
import com.example.data.repository.AiHealthRepository
import com.example.data.repository.EcosystemRepository
import com.example.data.repository.PatientCareRepository
import com.example.ui.components.Routes
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.screens.AdminPortalScreen
import com.example.ui.screens.AiAssistantScreen
import com.example.ui.screens.AppointmentsModuleScreen
import com.example.ui.screens.AuthScreen
import com.example.ui.screens.BloodDonorModuleScreen
import com.example.ui.screens.ChildVaccineModuleScreen
import com.example.ui.screens.CostEstimatorModuleScreen
import com.example.ui.screens.DoctorPortalScreen
import com.example.ui.screens.ElderlyCareModuleScreen
import com.example.ui.screens.EmergencySosModuleScreen
import com.example.ui.screens.HealthHubScreen
import com.example.ui.screens.HealthTrackerModuleScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.HospitalPortalScreen
import com.example.ui.screens.HospitalQueueModuleScreen
import com.example.ui.screens.MedicalRecordsModuleScreen
import com.example.ui.screens.MedicineModuleScreen
import com.example.ui.screens.MentalHealthModuleScreen
import com.example.ui.screens.OnboardingScreen
import com.example.ui.screens.PharmacyFinderModuleScreen
import com.example.ui.screens.PharmacyPortalScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.WomensHealthModuleScreen
import com.example.ui.theme.LifeCareTheme
import com.example.ui.viewmodel.AiAssistantViewModel
import com.example.ui.viewmodel.EcosystemViewModel
import com.example.ui.viewmodel.MainViewModel
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore

private data class TopNavItem(
    val route: String,
    val label: String,
    val icon: ImageVector,
    val tag: String
)

private val topNavItems = listOf(
    TopNavItem(Routes.HOME, "Home", Icons.Rounded.Home, "nav_home"),
    TopNavItem(Routes.APPOINTMENTS, "Care", Icons.Rounded.CalendarMonth, "nav_appointments"),
    TopNavItem(Routes.HEALTH, "Health", Icons.Rounded.Favorite, "nav_health"),
    TopNavItem(Routes.AI_ASSISTANT, "AI", Icons.Rounded.SmartToy, "nav_ai_assistant"),
    TopNavItem(Routes.PROFILE, "Profile", Icons.Rounded.Person, "nav_profile")
)

@Composable
fun LifeCareApp() {
    val systemDark = isSystemInDarkTheme()
    var darkThemeOverride by remember { mutableStateOf<Boolean?>(null) }

    val currentUser by Firebase.auth.authStateFlow()
        .collectAsStateWithLifecycle(initialValue = Firebase.auth.currentUser)

    val user = currentUser
    if (user == null) {
        LifeCareTheme(darkTheme = darkThemeOverride ?: systemDark) {
            AuthScreen(onAuthSuccess = {})
        }
        return
    }

    val uid = user.uid
    val isAdminUser = user.email.equals("720824103081@hit.edu.in", ignoreCase = true) && user.isEmailVerified

    key(uid) {
        val context = LocalContext.current
        val app = context.applicationContext as Application
        val careRepo = remember(uid) {
            val db = FirebaseFirestore.getInstance(app.getString(R.string.firestore_database_id))
            PatientCareRepository(db)
        }
        val ecoRepo = remember(uid) {
            val db = FirebaseFirestore.getInstance(app.getString(R.string.firestore_database_id))
            EcosystemRepository(db)
        }
        val aiRepo = remember(uid) { AiHealthRepository() }

        val mainVm: MainViewModel = viewModel(
            key = "main_$uid",
            factory = viewModelFactory {
                initializer { MainViewModel(careRepo, uid) }
            }
        )
        val ecoVm: EcosystemViewModel = viewModel(
            key = "eco_$uid",
            factory = viewModelFactory {
                initializer { EcosystemViewModel(ecoRepo, careRepo, uid, isAdminUser) }
            }
        )
        val aiVm: AiAssistantViewModel = viewModel(
            key = "ai_$uid",
            factory = viewModelFactory {
                initializer { AiAssistantViewModel(aiRepo, careRepo, uid) }
            }
        )

        val profileState by mainVm.userProfile.collectAsStateWithLifecycle()
        val profile = (profileState as? UiState.Success)?.data
        val isDark = darkThemeOverride ?: systemDark
        var editingProfile by remember { mutableStateOf(false) }

        LifeCareTheme(
            darkTheme = isDark,
            elderlyMode = profile?.elderlyMode == true
        ) {
            when (val pState = profileState) {
                is UiState.Loading -> {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            CircularProgressIndicator()
                            Text("Loading your LifeCare workspace...", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
                is UiState.Error -> {
                    val scope = rememberCoroutineScope()
                    val cm = remember(context) { CredentialManager.create(context) }
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            SafetyNoticeBanner(pState.message, isUrgent = true)
                            Button(onClick = { signOutLifeCare(cm, scope) }) {
                                Text("Sign Out")
                            }
                        }
                    }
                }
                is UiState.Success -> {
                    if (profile == null || !profile.consentAccepted || editingProfile) {
                        OnboardingScreen(
                            defaultName = user.displayName.orEmpty().ifBlank { "LifeCare Member" },
                            defaultEmail = user.email.orEmpty(),
                            existingProfile = profile,
                            onComplete = { displayName, phone, role, language, lowBw, elderly, consent, aiConsent, bloodGroup, allergies, emergencyNotes ->
                                mainVm.saveOnboardingProfile(
                                    displayName = displayName,
                                    email = user.email.orEmpty(),
                                    phone = phone,
                                    role = role,
                                    preferredLanguage = language,
                                    lowBandwidthMode = lowBw,
                                    elderlyMode = elderly,
                                    consentAccepted = consent,
                                    aiTrainingConsent = aiConsent,
                                    bloodGroup = bloodGroup,
                                    allergies = allergies,
                                    emergencyNotes = emergencyNotes,
                                    isNewProfile = profile == null
                                )
                                editingProfile = false
                            }
                        )
                    } else {
                        LifeCareMainShell(
                            uid = uid,
                            profile = profile,
                            isAdminUser = isAdminUser,
                            isDarkTheme = isDark,
                            onToggleDarkTheme = { darkThemeOverride = it },
                            onEditFullProfile = { editingProfile = true },
                            mainVm = mainVm,
                            ecoVm = ecoVm,
                            aiVm = aiVm
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun LifeCareMainShell(
    uid: String,
    profile: UserProfile,
    isAdminUser: Boolean,
    isDarkTheme: Boolean,
    onToggleDarkTheme: (Boolean) -> Unit,
    onEditFullProfile: () -> Unit,
    mainVm: MainViewModel,
    ecoVm: EcosystemViewModel,
    aiVm: AiAssistantViewModel
) {
    val navController = rememberNavController()
    val snackbarHostState = remember { SnackbarHostState() }
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val mainStatus by mainVm.statusMessage.collectAsStateWithLifecycle()
    val ecoStatus by ecoVm.statusMessage.collectAsStateWithLifecycle()

    LaunchedEffect(mainStatus) {
        mainStatus?.let {
            snackbarHostState.showSnackbar(it)
            mainVm.clearStatusMessage()
        }
    }
    LaunchedEffect(ecoStatus) {
        ecoStatus?.let {
            snackbarHostState.showSnackbar(it)
            ecoVm.clearStatusMessage()
        }
    }

    val medicinesState by mainVm.medicines.collectAsStateWithLifecycle()
    val readingsState by mainVm.healthReadings.collectAsStateWithLifecycle()
    val moodLogsState by mainVm.moodLogs.collectAsStateWithLifecycle()
    val recordsState by mainVm.medicalRecords.collectAsStateWithLifecycle()
    val contactsState by mainVm.emergencyContacts.collectAsStateWithLifecycle()
    val sosState by mainVm.mySosRequests.collectAsStateWithLifecycle()
    val cyclesState by mainVm.cycleLogs.collectAsStateWithLifecycle()
    val childrenState by mainVm.children.collectAsStateWithLifecycle()
    val expensesState by mainVm.expenses.collectAsStateWithLifecycle()
    val caregiverLinksState by mainVm.caregiverLinks.collectAsStateWithLifecycle()
    val notificationsState by mainVm.notifications.collectAsStateWithLifecycle()

    val doctorsState by ecoVm.doctors.collectAsStateWithLifecycle()
    val patientAppointmentsState by ecoVm.patientAppointments.collectAsStateWithLifecycle()
    val doctorAppointmentsState by ecoVm.doctorAppointments.collectAsStateWithLifecycle()
    val hospitalsState by ecoVm.hospitals.collectAsStateWithLifecycle()
    val patientTokensState by ecoVm.patientQueueTokens.collectAsStateWithLifecycle()
    val hospitalTokensState by ecoVm.hospitalQueueTokens.collectAsStateWithLifecycle()
    val pharmaciesState by ecoVm.pharmacies.collectAsStateWithLifecycle()
    val patientPharmReqsState by ecoVm.patientPharmacyRequests.collectAsStateWithLifecycle()
    val ownerPharmReqsState by ecoVm.pharmacyOwnerRequests.collectAsStateWithLifecycle()
    val bloodDonorsState by ecoVm.bloodDonors.collectAsStateWithLifecycle()
    val bloodRequestsState by ecoVm.bloodRequests.collectAsStateWithLifecycle()
    val adminUsersState = ecoVm.adminUsers?.collectAsStateWithLifecycle()?.value
    val adminSosState = ecoVm.adminSosLogs?.collectAsStateWithLifecycle()?.value

    val showTopLevelNav = currentRoute in topNavItems.map { it.route }

    val navigateTo: (String) -> Unit = { route ->
        if (route in topNavItems.map { it.route }) {
            navController.navigate(route) {
                popUpTo(navController.graph.findStartDestination().id) {
                    saveState = true
                }
                launchSingleTop = true
                restoreState = true
            }
        } else {
            navController.navigate(route) {
                launchSingleTop = true
            }
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useNavRail = maxWidth >= 840.dp

        Scaffold(
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            bottomBar = {
                if (showTopLevelNav && !useNavRail) {
                    NavigationBar(windowInsets = WindowInsets.navigationBars) {
                        topNavItems.forEach { item ->
                            NavigationBarItem(
                                selected = currentRoute == item.route,
                                onClick = { navigateTo(item.route) },
                                icon = { Icon(item.icon, contentDescription = item.label) },
                                label = { Text(item.label) },
                                modifier = Modifier.testTag(item.tag)
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (showTopLevelNav && useNavRail) {
                    NavigationRail(modifier = Modifier.fillMaxHeight()) {
                        topNavItems.forEach { item ->
                            NavigationRailItem(
                                selected = currentRoute == item.route,
                                onClick = { navigateTo(item.route) },
                                icon = { Icon(item.icon, contentDescription = item.label) },
                                label = { Text(item.label) },
                                modifier = Modifier.testTag(item.tag)
                            )
                        }
                    }
                }

                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.TopCenter
                ) {
                    NavHost(
                        navController = navController,
                        startDestination = Routes.HOME,
                        modifier = Modifier
                            .fillMaxSize()
                            .widthIn(max = 960.dp)
                    ) {
                        composable(Routes.HOME) {
                            HomeScreen(
                                profile = profile,
                                medicinesState = medicinesState,
                                appointmentsState = patientAppointmentsState,
                                readingsState = readingsState,
                                doctorsState = doctorsState,
                                hospitalsState = hospitalsState,
                                pharmaciesState = pharmaciesState,
                                notificationsState = notificationsState,
                                onNavigate = navigateTo,
                                onMarkMedicineTaken = { med -> mainVm.markMedicineStatus(med, "TAKEN") },
                                onMarkNotificationRead = { id -> mainVm.markNotificationRead(id) }
                            )
                        }

                        composable(Routes.APPOINTMENTS) {
                            AppointmentsModuleScreen(
                                isRuralConnectMode = false,
                                patientName = profile.displayName,
                                preferredLanguage = profile.preferredLanguage,
                                lowBandwidthMode = profile.lowBandwidthMode,
                                doctorsState = doctorsState,
                                appointmentsState = patientAppointmentsState,
                                onBookAppointment = ecoVm::bookAppointment,
                                onUpdateAppointment = ecoVm::rescheduleOrCancelAppointment,
                                onToggleLanguage = { lang -> mainVm.updateAccessibility(preferredLanguage = lang) },
                                onToggleLowBandwidth = { lowBw -> mainVm.updateAccessibility(lowBandwidthMode = lowBw) },
                                onBack = null
                            )
                        }

                        composable(Routes.HEALTH) {
                            HealthHubScreen(
                                medicinesState = medicinesState,
                                readingsState = readingsState,
                                isAdminUser = isAdminUser,
                                onNavigate = navigateTo
                            )
                        }

                        composable(Routes.AI_ASSISTANT) {
                            AiAssistantScreen(
                                viewModel = aiVm,
                                initialLanguage = profile.preferredLanguage,
                                lowBandwidthMode = profile.lowBandwidthMode,
                                onOpenEmergency = { navigateTo(Routes.MOD_EMERGENCY_SOS) },
                                onBack = null
                            )
                        }

                        composable(Routes.PROFILE) {
                            ProfileScreen(
                                profile = profile,
                                isAdminUser = isAdminUser,
                                isDarkTheme = isDarkTheme,
                                onToggleDarkTheme = onToggleDarkTheme,
                                onUpdateAccessibility = mainVm::updateAccessibility,
                                onEditFullProfile = onEditFullProfile,
                                onOpenPortal = navigateTo,
                                onSeedDemo = ecoVm::seedDemoEcosystem
                            )
                        }

                        // Dedicated Screens for Modules 1..15
                        composable(Routes.MOD_MEDICINES) {
                            MedicineModuleScreen(
                                medicinesState = medicinesState,
                                onAddMedicine = mainVm::addMedicine,
                                onMarkStatus = mainVm::markMedicineStatus,
                                onDeleteMedicine = mainVm::deleteMedicine,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_APPOINTMENTS) {
                            AppointmentsModuleScreen(
                                isRuralConnectMode = false,
                                patientName = profile.displayName,
                                preferredLanguage = profile.preferredLanguage,
                                lowBandwidthMode = profile.lowBandwidthMode,
                                doctorsState = doctorsState,
                                appointmentsState = patientAppointmentsState,
                                onBookAppointment = ecoVm::bookAppointment,
                                onUpdateAppointment = ecoVm::rescheduleOrCancelAppointment,
                                onToggleLanguage = { lang -> mainVm.updateAccessibility(preferredLanguage = lang) },
                                onToggleLowBandwidth = { lowBw -> mainVm.updateAccessibility(lowBandwidthMode = lowBw) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_VITALS) {
                            HealthTrackerModuleScreen(
                                readingsState = readingsState,
                                patientName = profile.displayName,
                                onAddReading = mainVm::addHealthReading,
                                onExportFeedback = mainVm::emitStatus,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_MENTAL_HEALTH) {
                            MentalHealthModuleScreen(
                                moodLogsState = moodLogsState,
                                onSaveMoodLog = mainVm::addMoodLog,
                                onBookCounselor = { navigateTo(Routes.MOD_APPOINTMENTS) },
                                onOpenCrisisHelp = { navigateTo(Routes.MOD_EMERGENCY_SOS) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_EMERGENCY_SOS) {
                            EmergencySosModuleScreen(
                                profile = profile,
                                contactsState = contactsState,
                                sosRequestsState = sosState,
                                hospitalsState = hospitalsState,
                                onAddContact = mainVm::addEmergencyContact,
                                onDeleteContact = mainVm::deleteEmergencyContact,
                                onTriggerSos = mainVm::triggerSos,
                                onResolveSos = mainVm::resolveSos,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_AI_HEALTH) {
                            AiAssistantScreen(
                                viewModel = aiVm,
                                initialLanguage = profile.preferredLanguage,
                                lowBandwidthMode = profile.lowBandwidthMode,
                                onOpenEmergency = { navigateTo(Routes.MOD_EMERGENCY_SOS) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_RECORDS) {
                            MedicalRecordsModuleScreen(
                                recordsState = recordsState,
                                onAddRecord = mainVm::addMedicalRecord,
                                onUpdateSharing = mainVm::updateRecordSharing,
                                onDeleteRecord = mainVm::deleteMedicalRecord,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_BLOOD_DONOR) {
                            BloodDonorModuleScreen(
                                currentUserId = uid,
                                currentUserName = profile.displayName,
                                donorsState = bloodDonorsState,
                                requestsState = bloodRequestsState,
                                onSaveDonorProfile = ecoVm::saveBloodDonor,
                                onCreateRequest = ecoVm::createBloodRequest,
                                onConsentDonate = ecoVm::consentToDonate,
                                onUpdateRequestStatus = ecoVm::updateBloodRequestStatus,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_RURAL_CARE) {
                            AppointmentsModuleScreen(
                                isRuralConnectMode = true,
                                patientName = profile.displayName,
                                preferredLanguage = profile.preferredLanguage,
                                lowBandwidthMode = profile.lowBandwidthMode,
                                doctorsState = doctorsState,
                                appointmentsState = patientAppointmentsState,
                                onBookAppointment = ecoVm::bookAppointment,
                                onUpdateAppointment = ecoVm::rescheduleOrCancelAppointment,
                                onToggleLanguage = { lang -> mainVm.updateAccessibility(preferredLanguage = lang) },
                                onToggleLowBandwidth = { lowBw -> mainVm.updateAccessibility(lowBandwidthMode = lowBw) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_WOMENS_HEALTH) {
                            WomensHealthModuleScreen(
                                cyclesState = cyclesState,
                                onAddCycleLog = mainVm::addCycleLog,
                                onBookObgyn = { navigateTo(Routes.MOD_APPOINTMENTS) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_ELDERLY_CARE) {
                            ElderlyCareModuleScreen(
                                elderlyMode = profile.elderlyMode,
                                caregiverLinksState = caregiverLinksState,
                                medicinesState = medicinesState,
                                onToggleElderlyMode = { enabled -> mainVm.updateAccessibility(elderlyMode = enabled) },
                                onAddCaregiverLink = mainVm::addCaregiverLink,
                                onUpdateWellness = mainVm::updateCaregiverWellness,
                                onOpenMedicines = { navigateTo(Routes.MOD_MEDICINES) },
                                onOpenSos = { navigateTo(Routes.MOD_EMERGENCY_SOS) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_HOSPITAL_QUEUE) {
                            HospitalQueueModuleScreen(
                                patientName = profile.displayName,
                                hospitalsState = hospitalsState,
                                tokensState = patientTokensState,
                                onTakeToken = ecoVm::takeQueueToken,
                                onCancelToken = ecoVm::cancelQueueToken,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_PHARMACY) {
                            PharmacyFinderModuleScreen(
                                patientName = profile.displayName,
                                pharmaciesState = pharmaciesState,
                                requestsState = patientPharmReqsState,
                                onCreateRequest = ecoVm::createPharmacyRequest,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_CHILD_VACCINE) {
                            ChildVaccineModuleScreen(
                                childrenState = childrenState,
                                onAddChild = mainVm::addChildProfile,
                                onUpdateVaccines = mainVm::updateChildVaccines,
                                onBookPediatrician = { navigateTo(Routes.MOD_APPOINTMENTS) },
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.MOD_COST_ESTIMATOR) {
                            CostEstimatorModuleScreen(
                                hospitalsState = hospitalsState,
                                expensesState = expensesState,
                                onAddExpense = mainVm::addExpense,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        // Role Management Portals
                        composable(Routes.PORTAL_DOCTOR) {
                            DoctorPortalScreen(
                                currentUserId = uid,
                                defaultName = profile.displayName,
                                doctorsState = doctorsState,
                                doctorAppointmentsState = doctorAppointmentsState,
                                onSaveDoctorProfile = ecoVm::saveDoctorProfile,
                                onUpdateAppointment = ecoVm::doctorUpdateAppointment,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.PORTAL_HOSPITAL) {
                            HospitalPortalScreen(
                                currentUserId = uid,
                                hospitalsState = hospitalsState,
                                hospitalTokensState = hospitalTokensState,
                                onSaveHospital = ecoVm::saveHospitalProfile,
                                onUpdateToken = ecoVm::hospitalUpdateToken,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.PORTAL_PHARMACY) {
                            PharmacyPortalScreen(
                                currentUserId = uid,
                                pharmaciesState = pharmaciesState,
                                pharmacyRequestsState = ownerPharmReqsState,
                                onSavePharmacy = ecoVm::savePharmacyProfile,
                                onUpdateRequestStatus = ecoVm::updatePharmacyRequestStatus,
                                onBack = { navController.popBackStack() }
                            )
                        }

                        composable(Routes.PORTAL_ADMIN) {
                            AdminPortalScreen(
                                isAdminUser = isAdminUser,
                                doctorsState = doctorsState,
                                hospitalsState = hospitalsState,
                                pharmaciesState = pharmaciesState,
                                adminUsersState = adminUsersState,
                                adminSosState = adminSosState,
                                onVerifyDoctor = ecoVm::adminVerifyDoctor,
                                onVerifyHospital = ecoVm::adminVerifyHospital,
                                onVerifyPharmacy = ecoVm::adminVerifyPharmacy,
                                onVerifyUser = ecoVm::adminVerifyUser,
                                onSeedDemo = ecoVm::seedDemoEcosystem,
                                onBack = { navController.popBackStack() }
                            )
                        }
                    }
                }
            }
        }
    }
}
