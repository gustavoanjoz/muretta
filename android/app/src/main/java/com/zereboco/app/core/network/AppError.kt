package com.zereboco.app.core.network

import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import retrofit2.HttpException
import java.io.IOException
import java.io.InterruptedIOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.net.ssl.SSLException
import kotlin.coroutines.cancellation.CancellationException

/**
 * Erro que a tela sabe mostrar. Separa "sem internet" e "conexão lenta" de erro do servidor,
 * porque a ação certa é diferente (esperar o sinal x tentar de novo x falar com a loja).
 */
sealed interface AppError {
    val message: String

    /** Aparelho sem rede ou servidor inalcançável. */
    data object Offline : AppError {
        override val message = "Sem internet. Confira o Wi-Fi ou os dados móveis."
    }

    /** A rede existe, mas a resposta demorou demais. */
    data object Slow : AppError {
        override val message = "A conexão está lenta. Tente de novo em instantes."
    }

    data class Server(val code: String, val status: Int) : AppError {
        override val message = serverMessages[code] ?: "Erro do servidor ($code)."
    }

    data object Decoding : AppError {
        override val message = "Resposta inesperada do servidor."
    }

    data object Unknown : AppError {
        override val message = "Algo deu errado. Tente de novo."
    }

    val isConnectivity: Boolean get() = this is Offline || this is Slow

    companion object {
        private val json = Json { ignoreUnknownKeys = true }

        /** Converte qualquer exceção de rede/servidor. Cancelamento nunca vira erro de tela. */
        fun from(t: Throwable): AppError = when (t) {
            is CancellationException -> throw t
            is SocketTimeoutException -> Slow
            is UnknownHostException, is ConnectException, is SSLException -> Offline
            is InterruptedIOException -> Slow
            is IOException -> Offline
            is HttpException -> {
                val body = runCatching { t.response()?.errorBody()?.string() }.getOrNull()
                val code = body?.let { runCatching { json.decodeFromString<ErrorBody>(it).error }.getOrNull() }
                Server(code ?: "http_${t.code()}", t.code())
            }
            is SerializationException -> Decoding
            else -> Unknown
        }

        /** Mensagens em português para os códigos de erro da API (as mesmas dos apps iOS e RN). */
        val serverMessages: Map<String, String> = mapOf(
            "invalid_code" to "Código incorreto.",
            "invalid_credentials" to "E-mail, celular ou senha incorretos.",
            "too_many_requests" to "Muitas tentativas. Espere um minuto e tente de novo.",
            "weak_password" to "A senha precisa ter de 6 a 128 caracteres.",
            "invalid_identifier" to "Digite um e-mail ou um celular com DDD.",
            "invalid_phone" to "Celular inválido. Use DDD + número.",
            "phone_in_use" to "Esse celular já está em outra conta.",
            "image_too_large" to "A foto é grande demais.",
            "unsupported_image" to "Formato de foto não aceito.",
            "code_expired" to "Código expirado. Peça outro.",
            "too_many_attempts" to "Muitas tentativas. Peça outro código.",
            "store_closed" to "A loja está fechada agora.",
            "out_of_range" to "A loja não entrega nesse endereço.",
            "out_of_delivery_area" to "A loja não entrega nesse endereço.",
            "product_unavailable" to "Um dos produtos não está mais à venda.",
            "invalid_transition" to "Esse pedido já mudou de status. Atualize a lista.",
            "status_changed_concurrently" to "Esse pedido já mudou de status. Atualize a lista.",
            "forbidden" to "Sua conta não tem acesso a essa área.",
            "no_store" to "Nenhuma loja ligada a esta conta.",
            "not_found" to "Não encontramos isso no servidor.",
            "missing_cep" to "Falta o CEP no endereço. Edite o endereço na Conta.",
            "missing_state" to "Falta a UF no endereço. Edite o endereço na Conta.",
            "missing_district" to "Falta o bairro no endereço.",
            "lat_lng_required" to "Não achamos esse endereço no mapa. Use \"Usar minha localização\" ou confira o CEP.",
            "out_of_stock" to "Um dos produtos acabou no estoque.",
            "below_min_order" to "O pedido não atingiu o valor mínimo da loja.",
            "unauthorized" to "Sua sessão expirou. Entre de novo na Conta.",
            "not_delivered" to "Só dá para avaliar depois da entrega.",
            "too_early_to_report" to "Dá para reportar quando o pedido sair para entrega.",
            "images_disabled" to "Envio de fotos ainda não está ligado no servidor.",
            "geocode_failed" to "Não achamos esse endereço no mapa. Confira rua, número e cidade.",
            "invalid_google_token" to "Não deu para entrar com o Google. Tente de novo.",
            "google_not_configured" to "Entrar com o Google ainda não está ligado no servidor.",
            "too_big_for_delivery" to "O pedido é grande demais para a entrega dessa loja. Tire alguns itens.",
            "address_not_found" to "Endereço não encontrado. Escolha o endereço de novo.",
            "store_not_found" to "Essa loja não está mais no app.",
            "order_not_found" to "Pedido não encontrado.",
            "invalid_items" to "Confira os itens do carrinho.",
            "invalid_qty" to "Confira as quantidades do carrinho.",
            "invalid_payment_method" to "Escolha a forma de pagamento.",
            "http_500" to "O servidor teve um problema. Tente de novo em instantes.",
            "http_502" to "O servidor está fora do ar. Tente de novo em instantes.",
            "http_503" to "O servidor está fora do ar. Tente de novo em instantes.",
            "http_504" to "O servidor demorou para responder. Tente de novo.",
        )
    }
}

/** Exceção que carrega um [AppError] (para o Paging, que trabalha com Throwable). */
class AppErrorException(val error: AppError) : Exception(error.message)

fun Throwable.toAppError(): AppError = if (this is AppErrorException) error else AppError.from(this)
