package com.example.ui.screens

import android.graphics.ImageDecoder
import android.os.Build
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.core.UiState
import com.example.data.model.AiMessage
import com.example.ui.components.BadgeTone
import com.example.ui.components.LifeCareCard
import com.example.ui.components.LifeCareModuleTopBar
import com.example.ui.components.SafetyNoticeBanner
import com.example.ui.components.StatusBadge
import com.example.ui.viewmodel.AiAssistantViewModel
import com.example.ui.viewmodel.AiStreamState

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AiAssistantScreen(
    viewModel: AiAssistantViewModel,
    initialLanguage: String,
    lowBandwidthMode: Boolean,
    onOpenEmergency: () -> Unit,
    onBack: (() -> Unit)? = null
) {
    val context = LocalContext.current
    val savedState by viewModel.savedMessages.collectAsStateWithLifecycle()
    val sessionMessages by viewModel.sessionMessages.collectAsStateWithLifecycle()
    val streamState by viewModel.streamState.collectAsStateWithLifecycle()
    val saveHistory by viewModel.saveHistoryWithConsent.collectAsStateWithLifecycle()

    var inputText by remember { mutableStateOf("") }
    var languageCode by remember(initialLanguage) { mutableStateOf(initialLanguage) }
    var showSymptomWizard by remember { mutableStateOf(false) }

    val savedMessages = (savedState as? UiState.Success)?.data.orEmpty()
    val displayMessages = if (saveHistory) savedMessages else sessionMessages

    val reportPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            try {
                val bitmap = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    val src = ImageDecoder.createSource(context.contentResolver, uri)
                    ImageDecoder.decodeBitmap(src)
                } else {
                    @Suppress("DEPRECATION")
                    MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
                }
                viewModel.analyzeReportBitmap(bitmap, inputText.trim(), languageCode)
                inputText = ""
            } catch (_: Exception) {
                // Handled gracefully if image decoding fails
            }
        }
    }

    Scaffold(
        topBar = {
            LifeCareModuleTopBar(
                title = "AI Health Companion",
                subtitle = "Educational guidance, report explainer & symptom guide",
                onBack = onBack
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    SafetyNoticeBanner(text = stringResource(id = R.string.ai_safety_disclaimer))
                }

                if (!lowBandwidthMode) {
                    item {
                        Image(
                            painter = painterResource(id = R.drawable.img_ai_assistant_banner),
                            contentDescription = "AI Health Assistant banner",
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(110.dp)
                                .clip(RoundedCornerShape(18.dp)),
                            contentScale = ContentScale.Crop
                        )
                    }
                }

                item {
                    LifeCareCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Language", style = MaterialTheme.typography.titleSmall)
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf("en" to "English", "ta" to "தமிழ்", "hi" to "हिन्दी").forEach { (code, label) ->
                                    FilterChip(
                                        selected = languageCode == code,
                                        onClick = { languageCode = code },
                                        label = { Text(label) }
                                    )
                                }
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Save conversation history (consent)", style = MaterialTheme.typography.bodySmall)
                            Switch(checked = saveHistory, onCheckedChange = { viewModel.setSaveHistoryConsent(it) })
                        }
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            OutlinedButton(onClick = { showSymptomWizard = true }) {
                                Icon(Icons.Rounded.Assignment, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Symptom Questionnaire")
                            }
                            OutlinedButton(
                                onClick = {
                                    reportPickerLauncher.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                    )
                                }
                            ) {
                                Icon(Icons.Rounded.PhotoLibrary, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Explain Report Image")
                            }
                        }
                    }
                }

                if (displayMessages.isEmpty() && streamState is AiStreamState.Idle) {
                    item {
                        LifeCareCard {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Rounded.SmartToy, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                Text("Try asking about:", style = MaterialTheme.typography.titleSmall)
                            }
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                listOf(
                                    "What does HbA1c mean in a blood test?",
                                    "Explain common causes of mild fever & hydration tips",
                                    "How do I read blood pressure numbers?"
                                ).forEach { sample ->
                                    FilterChip(
                                        selected = false,
                                        onClick = {
                                            viewModel.sendHealthQuestion(sample, languageCode, displayMessages)
                                        },
                                        label = { Text(sample) }
                                    )
                                }
                            }
                        }
                    }
                }

                items(displayMessages) { msg ->
                    AiChatBubble(msg = msg, onOpenEmergency = onOpenEmergency)
                }

                when (val s = streamState) {
                    is AiStreamState.Loading -> {
                        item {
                            LifeCareCard {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                                    Text("Analyzing safely with Gemini...", style = MaterialTheme.typography.bodyMedium)
                                }
                            }
                        }
                    }
                    is AiStreamState.Streaming -> {
                        item {
                            AiChatBubble(
                                msg = AiMessage(sender = "ASSISTANT", text = s.text, flaggedUrgent = s.text.contains("URGENT", true)),
                                onOpenEmergency = onOpenEmergency
                            )
                        }
                    }
                    is AiStreamState.Error -> {
                        item {
                            SafetyNoticeBanner(text = s.message, isUrgent = true)
                        }
                    }
                    AiStreamState.Idle -> {}
                }
            }

            // Input Composer
            Surface(
                tonalElevation = 3.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = inputText,
                        onValueChange = { inputText = it },
                        placeholder = { Text("Ask a health question...") },
                        maxLines = 3,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .weight(1f)
                            .testTag("ai_chat_input")
                    )
                    IconButton(
                        onClick = {
                            val q = inputText.trim()
                            if (q.isNotEmpty()) {
                                inputText = ""
                                viewModel.sendHealthQuestion(q, languageCode, displayMessages)
                            }
                        },
                        enabled = streamState !is AiStreamState.Loading,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(MaterialTheme.colorScheme.primary)
                            .testTag("ai_send_button")
                    ) {
                        Icon(
                            Icons.AutoMirrored.Rounded.Send,
                            contentDescription = "Send health question",
                            tint = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                }
            }
        }
    }

    if (showSymptomWizard) {
        SymptomQuestionnaireDialog(
            onDismiss = { showSymptomWizard = false },
            onSubmit = { compiledPrompt ->
                showSymptomWizard = false
                viewModel.sendHealthQuestion(compiledPrompt, languageCode, displayMessages)
            }
        )
    }
}

@Composable
private fun AiChatBubble(msg: AiMessage, onOpenEmergency: () -> Unit) {
    val isUser = msg.sender == "USER"
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
    ) {
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = when {
                msg.flaggedUrgent -> MaterialTheme.colorScheme.errorContainer
                isUser -> MaterialTheme.colorScheme.primary
                else -> MaterialTheme.colorScheme.surface
            },
            border = if (!isUser && !msg.flaggedUrgent) {
                androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
            } else null,
            modifier = Modifier.fillMaxWidth(0.9f)
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                if (msg.flaggedUrgent) {
                    StatusBadge("URGENT WARNING DETECTED", BadgeTone.EMERGENCY)
                }
                Text(
                    text = msg.text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = when {
                        msg.flaggedUrgent -> MaterialTheme.colorScheme.onErrorContainer
                        isUser -> MaterialTheme.colorScheme.onPrimary
                        else -> MaterialTheme.colorScheme.onSurface
                    }
                )
                if (msg.flaggedUrgent) {
                    Button(onClick = onOpenEmergency) {
                        Text("Open Emergency SOS & Hospitals")
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SymptomQuestionnaireDialog(
    onDismiss: () -> Unit,
    onSubmit: (String) -> Unit
) {
    var mainSymptom by remember { mutableStateOf("") }
    var duration by remember { mutableStateOf("1-2 days") }
    var severity by remember { mutableStateOf("Mild") }
    var redFlags by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Structured Symptom Check") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = mainSymptom,
                    onValueChange = { mainSymptom = it },
                    label = { Text("Primary symptom (e.g., headache, sore throat)") },
                    modifier = Modifier.fillMaxWidth()
                )
                Text("Duration", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("Today", "1-2 days", "3-7 days", "> 1 week").forEach { d ->
                        FilterChip(selected = duration == d, onClick = { duration = d }, label = { Text(d) })
                    }
                }
                Text("Severity", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("Mild", "Moderate", "Severe").forEach { s ->
                        FilterChip(selected = severity == s, onClick = { severity = s }, label = { Text(s) })
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Chest pain / shortness of breath / fainting?", style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                    Switch(checked = redFlags, onCheckedChange = { redFlags = it })
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (mainSymptom.trim().isNotEmpty()) {
                        val prompt = "Structured Symptom Questionnaire: Symptom='$mainSymptom', Duration='$duration', Severity='$severity', EmergencyWarningSignsPresent=$redFlags. Please share educational explanations of possible general causes, safe self-care questions, and guidance on when to see a doctor."
                        onSubmit(prompt)
                    }
                }
            ) { Text("Ask AI Guide") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}
