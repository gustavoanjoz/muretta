package com.muretta.app.ui.category

import com.muretta.app.designsystem.theme.isLargeText
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.sp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.foundation.layout.BoxWithConstraints
import com.muretta.app.designsystem.component.CategoryTile
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.ui.common.MurettaTopBar

/** Todas as categorias (3 por linha). Usa a mesma loja da Início para abrir cada uma. */
@Composable
fun AllCategoriesScreen(
    onBack: () -> Unit,
    onOpenCategory: (id: String, name: String, storeId: String?) -> Unit,
    viewModel: AllCategoriesViewModel = hiltViewModel(),
) {
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    val homeStoreId by viewModel.homeStoreId.collectAsStateWithLifecycle()
    Scaffold(topBar = { MurettaTopBar("Categorias", onBack = onBack) }) { padding ->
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
                        val style = MaterialTheme.typography.labelLarge
                        // Nome de uma palavra só ("Ferramentas") encolhe até caber, em vez de quebrar no meio.
                        BasicText(
                            category.name,
                            style = style.copy(textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurface),
                            maxLines = if (' ' in category.name) 2 else 1,
                            autoSize = TextAutoSize.StepBased(minFontSize = 10.sp, maxFontSize = style.fontSize, stepSize = 0.5.sp),
                        )
                    }
                }
            }
        }
    }
}
