# kotlinx.serialization: as regras vêm nas bibliotecas (R8 completo).
# Retrofit: as regras vêm no jar. Mantém as interfaces da API com genéricos (suspend + Response).
-keepattributes Signature, InnerClasses, EnclosingMethod, RuntimeVisibleAnnotations, AnnotationDefault
-keep,allowobfuscation,allowshrinking interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class retrofit2.Response
-keep,allowobfuscation,allowshrinking class kotlin.coroutines.Continuation

# Mensagens de erro legíveis nos relatórios de falha.
-keepattributes SourceFile, LineNumberTable
-renamesourcefileattribute SourceFile
