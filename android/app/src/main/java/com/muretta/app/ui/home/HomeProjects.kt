package com.muretta.app.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.muretta.app.core.model.Category
import com.muretta.app.designsystem.component.CategoryTile
import com.muretta.app.designsystem.component.SectionTitle
import com.muretta.app.designsystem.theme.Bricolage
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.isLargeText
import com.muretta.app.ui.catalog.shelfCardWidth

/** Tarefa de casa que leva a uma categoria (seção "Para o seu projeto", igual à do iOS). */
@Immutable
internal data class HomeProject(val title: String, val subtitle: String, val categoryId: String) {
    companion object {
        val All = listOf(
            HomeProject("Pintar um quarto", "Tinta, rolo, fita e lona", "tintas"),
            HomeProject("Trocar a torneira", "Torneira, veda-rosca e chave", "hidraulica"),
            HomeProject("Instalar luminária", "Lâmpada, fio e fita isolante", "iluminacao"),
            HomeProject("Pendurar quadros", "Bucha, parafuso e furadeira", "ferragens"),
            HomeProject("Trocar tomada", "Tomada, espelho e chave de teste", "eletrica"),
            HomeProject("Cuidar do jardim", "Mangueira, terra e poda", "jardim"),
        )
    }
}

@Composable
internal fun ProjectsShelf(categories: List<Category>, onOpen: (Category) -> Unit, modifier: Modifier = Modifier) {
    val projects = remember(categories) {
        val byId = categories.associateBy { it.id }
        HomeProject.All.mapNotNull { p -> byId[p.categoryId]?.let { p to it } }
    }
    if (projects.isEmpty()) return
    val lines = if (isLargeText()) 4 else 2
    Column(modifier, verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        SectionTitle("Para o seu projeto")
        LazyRow(contentPadding = PaddingValues(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            items(projects, key = { it.first.categoryId }) { (project, category) ->
                Column(
                    Modifier
                        .width(shelfCardWidth() + Spacing.lg)
                        .clip(CardShape)
                        .background(MaterialTheme.colorScheme.surfaceContainer)
                        .clickable { onOpen(category) }
                        .clearAndSetSemantics {
                            contentDescription = "${project.title}. ${project.subtitle}"
                            role = Role.Button
                        }
                        .padding(Spacing.md),
                    verticalArrangement = Arrangement.spacedBy(Spacing.sm),
                ) {
                    CategoryTile(category.id, category.name, size = 48.dp, modifier = Modifier.padding(top = Spacing.xs, bottom = Spacing.sm))
                    Text(
                        project.title,
                        style = MaterialTheme.typography.titleMedium.copy(fontFamily = Bricolage),
                        minLines = lines,
                        maxLines = lines,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        project.subtitle,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        minLines = lines,
                        maxLines = lines,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}
