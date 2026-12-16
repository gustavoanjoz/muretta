package com.zereboco.app.core.util

import java.text.ParseException
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

/**
 * Datas da API (ISO 8601 em UTC, ex.: 2026-12-16T14:30:00.000Z). Sem java.time, que só existe
 * a partir do Android 8 (o app vai até o 7.0).
 */
object Time {
    private val patterns = listOf("yyyy-MM-dd'T'HH:mm:ss.SSSX", "yyyy-MM-dd'T'HH:mm:ssX", "yyyy-MM-dd HH:mm:ss")

    fun parseIso(text: String?): Long? {
        if (text.isNullOrBlank()) return null
        for (p in patterns) {
            val f = SimpleDateFormat(p, Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }
            try {
                return f.parse(text)?.time
            } catch (_: ParseException) {
            }
        }
        return null
    }

    /** "14:30" no fuso do aparelho. */
    fun clock(millis: Long, zone: TimeZone = TimeZone.getDefault()): String =
        SimpleDateFormat("HH:mm", Locale.ROOT).apply { timeZone = zone }.format(millis)

    /** "hoje, 14:30", "ontem, 09:10" ou "12/12, 18:05". */
    fun dayAndClock(millis: Long, now: Long = System.currentTimeMillis(), zone: TimeZone = TimeZone.getDefault()): String {
        val day = Calendar.getInstance(zone).apply { timeInMillis = millis }
        val today = Calendar.getInstance(zone).apply { timeInMillis = now }
        val sameYear = day.get(Calendar.YEAR) == today.get(Calendar.YEAR)
        val diff = today.get(Calendar.DAY_OF_YEAR) - day.get(Calendar.DAY_OF_YEAR)
        val label = when {
            sameYear && diff == 0 -> "hoje"
            sameYear && diff == 1 -> "ontem"
            else -> SimpleDateFormat("dd/MM", Locale.ROOT).apply { timeZone = zone }.format(millis)
        }
        return "$label, ${clock(millis, zone)}"
    }
}
