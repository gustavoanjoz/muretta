package com.zereboco.app.core.device

import android.app.ActivityManager
import android.content.Context

/**
 * O que o aparelho aguenta. Aparelhos de entrada (1 a 3 GB de RAM) recebem cache de fotos menor,
 * fotos em RGB_565 (metade da memória) e sem animações de troca de foto.
 */
class DeviceProfile(context: Context) {
    private val am = context.getSystemService(ActivityManager::class.java)

    /** Memória que o Android dá ao app, em MB (ex.: 96 a 192 em aparelhos baratos). */
    val memoryClassMb: Int = am.memoryClass

    /** Aparelho de entrada: Android Go, ou pouca memória por app. */
    val isLowEnd: Boolean = am.isLowRamDevice || memoryClassMb <= 192

    /** Parte da memória do app para fotos já abertas: 15% (10% nos aparelhos de entrada). */
    val imageMemoryPercent: Double = if (isLowEnd) 0.10 else 0.15
}
