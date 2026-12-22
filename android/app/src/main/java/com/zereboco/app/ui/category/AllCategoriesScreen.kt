package com.zereboco.app.ui.category

import com.zereboco.app.designsystem.theme.isLargeText
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextAlign
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.foundation.layout.BoxWithConstraints
import com.zereboco.app.designsystem.component.CategoryTile
import com.zereboco.app.designsystem.theme.Spacing
import com.zereboco.app.ui.common.ZeTopBar

/** Todas as categorias (3 por linha). Usa a mesma loja da Início para abrir cada uma. */
@Composable
fun AllCategoriesScreen(
    onBack: () -> Unit,
    onOpenCategory: (id: String, name: String, storeId: String?) -> Unit,
    viewModel: AllCategoriesViewModel = hiltViewModel(),
) {
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    val homeStoreId by viewModel.homeStoreId.collectAsStateWithLifecycle()
    Scaffold(topBar = { ZeTopBar("Categorias", onBack = onBack) }) { padding ->
        LazyVerticalGrid(
            columns = GridCells.Fixed(if (isLargeText()) 2 else 3),
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(
                start = Spacing.md, end = Spacing.md,
                top = padding.calculateTopPadding() + Spacing.lg,
                bottom = padding.calculateBottomPadding() + Spacing.xl,
            ),
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.lg),
        ) {
            items(categories, key = { it.id }) { category ->
                BoxWithConstraints(Modifier.fillMaxWidth()) {
                    val size = maxWidth
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .clickable { onOpenCategory(category.id, category.name, homeStoreId) }
                            .clearAndSetSemantics {
                                contentDescription = category.name
                                role = Role.Button
                            },
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(Spacing.sm),
                    ) {
                        CategoryTile(category.id, category.name, size = size)
                        Text(
                            category.name,
                            style = MaterialTheme.typography.labelLarge,
                            textAlign = TextAlign.Center,
                            maxLines = 2,
                        )
                    }
                }
            }
        }
    }
}
