package com.zereboco.app.core.util

import java.text.Normalizer
import kotlin.math.abs
import kotlin.math.roundToInt

/** Espaço que não quebra: com fonte grande, "R$" e o valor continuam na mesma linha. */
private const val NBSP = "\u00A0"

/** Formata centavos em reais: 1890 → "R$ 18,90" (sem depender do Locale do aparelho). */
fun formatMoney(cents: Int): String {
    val negative = cents < 0
    val value = abs(cents.toLong())
    val reais = (value / 100).toString().reversed().chunked(3).joinToString(".").reversed()
    val centavos = (value % 100).toString().padStart(2, '0')
    return "${if (negative) "-" else ""}R$$NBSP$reais,$centavos"
}

/** Partes do preço para o texto com "R$" e centavos menores: ("R$", "18", ",90"). */
data class MoneyParts(val currency: String, val main: String, val decimals: String)

fun moneyParts(cents: Int): MoneyParts {
    val text = formatMoney(cents).removePrefix("-").removePrefix("R$$NBSP")
    val comma = text.lastIndexOf(',')
    val sign = if (cents < 0) "-" else ""
    return MoneyParts("R$", sign + text.substring(0, comma), text.substring(comma))
}

/** "1,2 km", "850 m" ou "Bem perto" (abaixo de 100 m, "0 m" parece erro). */
fun formatDistance(km: Double): String =
    if (km < 0.1) "Bem perto"
    else if (km < 1) "${((km * 1000) / 50).roundToInt() * 50} m"
    else "%.1f km".format(java.util.Locale.ROOT, km).replace('.', ',')

/** Texto sem acento e em minúsculas, para busca local. */
fun String.fold(): String =
    Normalizer.normalize(this, Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "").lowercase()
