package com.example.data.repository

import android.graphics.Bitmap
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.content
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withTimeout

private const val AI_TAG = "AiHealthRepo"

class AiHealthRepository {

    private val safetySystemInstruction: Content by lazy {
        content {
            text(
                """
                You are LifeCare Health Information Companion, an educational healthcare assistant.
                Strict medical safety rules you MUST ALWAYS obey:
                1. NEVER claim to provide a definitive medical diagnosis.
                2. NEVER independently prescribe medicines or recommend changing a patient's medication dosage.
                3. ALWAYS clearly communicate uncertainty and encourage consulting a qualified healthcare professional.
                4. If the user describes emergency warning signs (such as chest pain, trouble breathing, severe bleeding, stroke symptoms, sudden confusion, loss of consciousness, or self-harm thoughts), immediately start with "[URGENT WARNING]" and advise calling local emergency services (112 / 108 / 911) or going to the nearest emergency room right away.
                5. Support clear, compassionate explanations of medical terminology, lab/prescription report concepts, general wellness tips, and medicine education from general public clinical knowledge.
                6. Respond in the requested language (e.g., English or Tamil when requested) using simple, patient-friendly language.
                """.trimIndent()
            )
        }
    }

    private val model by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-3.8-flash",
            systemInstruction = safetySystemInstruction
        )
    }

    fun streamHealthGuidance(
        userPrompt: String,
        languageCode: String,
        historyPairs: List<Pair<String, String>> = emptyList()
    ): Flow<String> = flow {
        val languageInstruction = when (languageCode) {
            "ta" -> "Please respond in clear, natural Tamil (தமிழ்), keeping medical terms easy to understand."
            "hi" -> "Please respond in clear, natural Hindi (हिन्दी), keeping medical terms easy to understand."
            else -> "Please respond in clear, empathetic English."
        }
        val conversationContext = if (historyPairs.isNotEmpty()) {
            historyPairs.takeLast(6).joinToString("\n") { (sender, msg) ->
                "$sender: $msg"
            } + "\n"
        } else {
            ""
        }
        val fullPrompt = "$languageInstruction\n$conversationContext\nUser question: $userPrompt"

        val accumulated = StringBuilder()
        try {
            withTimeout(60_000L) {
                model.generateContentStream(fullPrompt).collect { chunk ->
                    val delta = chunk.text.orEmpty()
                    if (delta.isNotEmpty()) {
                        accumulated.append(delta)
                        emit(accumulated.toString())
                    }
                }
            }
            if (accumulated.isBlank()) {
                throw IllegalStateException("AI assistant returned an empty response.")
            }
        } catch (e: TimeoutCancellationException) {
            Log.e(AI_TAG, "AI streaming timed out", e)
            throw IllegalStateException("The assistant timed out after 60 seconds. Please try again.")
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(AI_TAG, "AI streaming error", e)
            throw e
        }
    }

    suspend fun explainMedicalReportImage(
        bitmap: Bitmap,
        userQuestion: String,
        languageCode: String
    ): Result<String> {
        return try {
            val languageNote = if (languageCode == "ta") {
                "Explain in Tamil (தமிழ்) with simple everyday words."
            } else {
                "Explain in clear, patient-friendly English."
            }
            val response = withTimeout(60_000L) {
                model.generateContent(
                    content {
                        image(bitmap)
                        text(
                            "$languageNote Summarize what is shown in this uploaded medical report or prescription, explain any medical terminology, highlight general reference concepts, and remind the patient to review it with their doctor without providing a diagnosis or changing dosages. User note: ${userQuestion.ifBlank { "Please explain this report." }}"
                        )
                    }
                )
            }
            val text = response.text
            if (text.isNullOrBlank()) {
                Result.failure(IllegalStateException("AI assistant returned an empty analysis."))
            } else {
                Result.success(text)
            }
        } catch (e: TimeoutCancellationException) {
            Log.e(AI_TAG, "Report analysis timed out", e)
            Result.failure(IllegalStateException("Report explanation timed out. Please try a clearer or smaller image."))
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(AI_TAG, "Report explanation failed", e)
            Result.failure(e)
        }
    }
}
