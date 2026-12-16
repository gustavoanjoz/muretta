package com.zereboco.app.core.di

import android.content.Context
import androidx.room.Room
import com.zereboco.app.BuildConfig
import com.zereboco.app.core.database.ZeRebocoDatabase
import com.zereboco.app.core.device.DeviceProfile
import com.zereboco.app.core.userdb.UserDatabase
import com.zereboco.app.core.network.AuthInterceptor
import com.zereboco.app.core.network.ConnectivityMonitor
import com.zereboco.app.core.network.HeadersInterceptor
import com.zereboco.app.core.network.RetryInterceptor
import com.zereboco.app.core.network.ServerConfig
import com.zereboco.app.core.network.ZeRebocoApi
import com.zereboco.app.core.session.SessionStore
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.serialization.json.Json
import okhttp3.Cache
import okhttp3.ConnectionPool
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit
import javax.inject.Qualifier
import javax.inject.Singleton

/** Escopo que vive enquanto o app vive (trabalhos que não podem parar quando a tela fecha). */
@Qualifier
@Retention(AnnotationRetention.BINARY)
annotation class AppScope

@Module
@InstallIn(SingletonComponent::class)
object AppModule {

    @Provides
    @Singleton
    @AppScope
    fun appScope(): CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @Provides
    @Singleton
    fun json(): Json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
        coerceInputValues = true
    }

    @Provides
    @Singleton
    fun deviceProfile(@ApplicationContext context: Context) = DeviceProfile(context)

    @Provides
    @Singleton
    fun serverConfig() = ServerConfig()

    @Provides
    @Singleton
    fun connectivity(@ApplicationContext context: Context, @AppScope scope: CoroutineScope) =
        ConnectivityMonitor(context, scope)

    /**
     * Um cliente HTTP só para o app inteiro (API e fotos): reaproveita conexões e o cache.
     * Tempos pensados para 3G fraco: conectar pode demorar, mas uma resposta parada por 20 s
     * é tratada como "conexão lenta" para a pessoa poder tentar de novo.
     */
    @Provides
    @Singleton
    fun okHttp(@ApplicationContext context: Context, server: ServerConfig, session: SessionStore): OkHttpClient =
        OkHttpClient.Builder()
            .cache(Cache(context.cacheDir.resolve("http"), 10L * 1024 * 1024))
            .connectionPool(ConnectionPool(5, 2, TimeUnit.MINUTES))
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .writeTimeout(20, TimeUnit.SECONDS)
            .callTimeout(45, TimeUnit.SECONDS)
            .retryOnConnectionFailure(true)
            // Ordem importa: o token entra antes de o host provisório virar o servidor real.
            .addInterceptor(AuthInterceptor(token = session::currentToken, onExpired = session::expire))
            .addInterceptor(server.interceptor)
            .addInterceptor(HeadersInterceptor("ZeReboco-Android/${BuildConfig.VERSION_NAME}"))
            .addInterceptor(RetryInterceptor())
            .build()

    @Provides
    @Singleton
    fun retrofit(client: OkHttpClient, json: Json): Retrofit =
        Retrofit.Builder()
            .baseUrl(ServerConfig.PLACEHOLDER_URL)
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()

    @Provides
    @Singleton
    fun api(retrofit: Retrofit): ZeRebocoApi = retrofit.create(ZeRebocoApi::class.java)

    @Provides
    @Singleton
    fun database(@ApplicationContext context: Context): ZeRebocoDatabase =
        Room.databaseBuilder(context, ZeRebocoDatabase::class.java, "zereboco.db")
            // O banco é só cache do catálogo: se um dia faltar uma migração, recomeça vazio em vez de fechar o app.
            .fallbackToDestructiveMigration(dropAllTables = true)
            .build()

    /** Dados da pessoa (carrinho). Sem migração destrutiva: faltou migração = o teste/CI falha. */
    @Provides
    @Singleton
    fun userDatabase(@ApplicationContext context: Context): UserDatabase =
        Room.databaseBuilder(context, UserDatabase::class.java, "usuario.db")
            .addMigrations(*UserDatabase.ALL_MIGRATIONS)
            .build()
}
