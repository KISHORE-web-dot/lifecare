package com.example.ui.viewmodel

import android.graphics.Bitmap
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.core.UiState
import com.example.core.asUiStateFlow
import com.example.data.model.AiMessage
import com.example.data.repository.AiHealthRepository
import com.example.data.repository.PatientCareRepository
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface AiStreamState {
    data object Idle : AiStreamState
    data object Loading : AiStreamState
    data class Streaming(val text: String) : AiStreamState
    data class Error(val message: String) : AiStreamState
}

class AiAssistantViewModel(
    private val aiRepo: AiHealthRepository,
    private val careRepo: PatientCareRepository,
    private val currentUserId: String
) : ViewModel() {

    val savedMessages: StateFlow<UiState<List<AiMessage>>> =
        careRepo.observeAiMessages(currentUserId)
            .asUiStateFlow(viewModelScope, "AiVM", "Unable to load saved conversations.")

    private val _streamState = MutableStateFlow<AiStreamState>(AiStreamState.Idle)
    val streamState: StateFlow<AiStreamState> = _streamState.asStateFlow()

    private val _sessionMessages = MutableStateFlow<List<AiMessage>>(emptyList())
    val sessionMessages: StateFlow<List<AiMessage>> = _sessionMessages.asStateFlow()

    private val _saveHistoryWithConsent = MutableStateFlow(true)
    val saveHistoryWithConsent: StateFlow<Boolean> = _saveHistoryWithConsent.asStateFlow()

    fun setSaveHistoryConsent(consent: Boolean) {
        _saveHistoryWithConsent.value = consent
    }

    fun sendHealthQuestion(
        prompt: String,
        languageCode: String,
        existingMessages: List<AiMessage>
    ) {
        val clean = prompt.trim()
        if (clean.isEmpty()) return

        viewModelScope.launch {
            val userMsg = AiMessage(
                userId = currentUserId,
                sender = "USER",
                text = clean,
                languageCode = languageCode,
                flaggedUrgent = false
            )
            _sessionMessages.value = _sessionMessages.value + userMsg
            if (_saveHistoryWithConsent.value) {
                careRepo.saveAiMessage("USER", clean, languageCode, false)
            }

            _streamState.value = AiStreamState.Loading
            var finalReply = ""
            try {
                val historyPairs = existingMessages.takeLast(6).map { it.sender to it.text }
                aiRepo.streamHealthGuidance(clean, languageCode, historyPairs).collect { partial ->
                    finalReply = partial
                    _streamState.value = AiStreamState.Streaming(partial)
                }
                val urgent = finalReply.contains("[URGENT WARNING]", ignoreCase = true)
                val assistantMsg = AiMessage(
                    userId = currentUserId,
                    sender = "ASSISTANT",
                    text = finalReply,
                    languageCode = languageCode,
                    flaggedUrgent = urgent
                )
                if (_saveHistoryWithConsent.value) {
                    careRepo.saveAiMessage("ASSISTANT", finalReply, languageCode, urgent)
                } else {
                    _sessionMessages.value = _sessionMessages.value + assistantMsg
                }
                _streamState.value = AiStreamState.Idle
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _streamState.value = AiStreamState.Error(
                    e.localizedMessage ?: "AI assistant could not respond right now."
                )
            }
        }
    }

    fun analyzeReportBitmap(bitmap: Bitmap, question: String, languageCode: String) {
        viewModelScope.launch {
            _streamState.value = AiStreamState.Loading
            val promptSummary = "Uploaded medical report image: ${question.ifBlank { "Explain this report" }}"
            if (_saveHistoryWithConsent.value) {
                careRepo.saveAiMessage("USER", promptSummary, languageCode, false)
            } else {
                _sessionMessages.value = _sessionMessages.value + AiMessage(
                    userId = currentUserId,
                    sender = "USER",
                    text = promptSummary,
                    languageCode = languageCode
                )
            }

            val result = aiRepo.explainMedicalReportImage(bitmap, question, languageCode)
            result.fold(
                onSuccess = { reply ->
                    val urgent = reply.contains("[URGENT WARNING]", ignoreCase = true)
                    if (_saveHistoryWithConsent.value) {
                        careRepo.saveAiMessage("ASSISTANT", reply, languageCode, urgent)
                    } else {
                        _sessionMessages.value = _sessionMessages.value + AiMessage(
                            userId = currentUserId,
                            sender = "ASSISTANT",
                            text = reply,
                            languageCode = languageCode,
                            flaggedUrgent = urgent
                        )
                    }
                    _streamState.value = AiStreamState.Idle
                },
                onFailure = { err ->
                    _streamState.value = AiStreamState.Error(
                        err.localizedMessage ?: "Unable to analyze the uploaded report."
                    )
                }
            )
        }
    }

    fun dismissError() {
        _streamState.value = AiStreamState.Idle
    }
}
