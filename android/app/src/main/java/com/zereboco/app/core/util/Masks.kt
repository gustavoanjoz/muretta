package com.zereboco.app.core.util

/**
 * Máscaras dos campos de texto (regra de design: todo campo com formato conhecido é formatado
 * enquanto a pessoa digita). Mesmas regras dos apps iOS (Views/Masks.swift) e RN (lib/masks.ts).
 */
object Masks {
    /** Só os dígitos; tira o +55 de celulares colados com código do país. */
    fun phoneDigits(text: String): String {
        var d = text.filter(Char::isDigit)
        if (d.length > 11 && d.startsWith("55")) d = d.drop(2)
        return d
    }

    fun phone(text: String): String {
        val d = phoneDigits(text).take(11)
        if (d.isEmpty()) return ""
        if (d.length <= 2) return "($d"
        val ddd = d.take(2)
        val rest = d.drop(2)
        val split = if (d.length == 11) 5 else 4
        return if (rest.length <= split) "($ddd) $rest" else "($ddd) ${rest.take(split)}-${rest.drop(split)}"
    }

    fun cep(text: String): String {
        val d = text.filter(Char::isDigit).take(8)
        return if (d.length > 5) "${d.take(5)}-${d.drop(5)}" else d
    }

    fun money(text: String): String {
        val d = text.filter(Char::isDigit).trimStart('0').take(9)
        return if (d.isEmpty()) "" else formatMoney(d.toInt())
    }

    fun uf(text: String): String = text.filter(Char::isLetter).take(2).uppercase()

    fun digits(text: String, max: Int): String = text.filter(Char::isDigit).take(max)

    /** E-mail fica como está; se parece celular, formata como celular. */
    fun emailOrPhone(text: String): String {
        val trimmed = text.trim()
        val looksLikePhone = trimmed.isNotEmpty() && trimmed.all { it.isDigit() || it in " ()-+" }
        return if (looksLikePhone) phone(trimmed) else text
    }

    /** Valor em centavos de um campo com máscara de dinheiro. */
    fun centsFromMoney(text: String): Int? = text.filter(Char::isDigit).takeIf { it.isNotEmpty() }?.toIntOrNull()
}
