import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Cada arquivo .md em src/content/projetos vira um card na home e uma página de estudo de caso.
// A versão em inglês do mesmo projeto fica em src/content/projetos-en, com o mesmo nome de arquivo.
const esquema = ({ image }: SchemaContext) =>
    z.object({
    title: z.string(),
    summary: z.string(),
    // Antes → depois em uma linha, mostrado na home abaixo do card do projeto
    before: z.string().optional(),
    after: z.string().optional(),
    kind: z.string(),
    tools: z.array(z.string()),
    order: z.number().default(99),
    repo: z.string().optional(),
    dashboard: z.string().optional(),
    // Simulação interativa mostrada no topo do estudo de caso
    demo: z.enum(['notebooks']).optional(),
    // Os prints da home (imagens em src/assets): o que abre e o segundo, trocado pelo botão embaixo
    cover: image().optional(),
    coverHover: image().optional(),
    // Ficha do cabeçalho do estudo de caso: onde foi feito e o que foi entregue
    context: z.string().optional(),
    deliverable: z.string().optional(),
    // Números em destaque logo depois da simulação (tirados do próprio texto do estudo)
    stats: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  });

const projetos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projetos' }),
  schema: esquema,
});

const projetosEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projetos-en' }),
  schema: esquema,
});

export const collections = { projetos, projetosEn };
