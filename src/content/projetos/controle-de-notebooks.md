---
title: Licenças, segurança e custos do Microsoft 365
summary: Um painel que mostra, num lugar só, quem usa qual licença, quais equipamentos ainda não estão seguros e quanto isso custa, com um histórico que se monta sozinho todo mês.
before: Cada colaborador consultado um a um no 365 Admin, sem registro de antivírus, de LAPS ou do custo das licenças.
after: Cinco abas, licenças, custos, equipamentos, segurança e evolução mês a mês, e uma foto da base guardada sozinha todo dia 1.
kind: Extração e Tratamento
tools: [Microsoft 365, Excel, Power BI, Power Automate]
order: 1
demo: notebooks
cover: ../../assets/projetos/notebooks-licencas.png
coverHover: ../../assets/projetos/notebooks-seguranca.png
context: Estágio de TI · Hebe's Life Science
---

## O problema

Para saber a licença de uma pessoa e se o computador dela estava seguro, era preciso abrir o 365 Admin e consultar um por um. Antivírus, LAPS e custo por setor não eram registrados em lugar nenhum.

## O que eu fiz

Extraí a base do Microsoft 365 para o Excel. Os preços das licenças e dos equipamentos ficam numa aba própria, então um reajuste é uma célula.

No Power BI, montei cinco abas: licenças, custos, equipamentos, segurança e evolução.

No dia 1 de cada mês, um fluxo do Power Automate guarda uma foto da planilha e me avisa por e-mail. É com essas fotos que o painel mostra o que mudou de um mês para o outro. O resumo eu exporto em PDF.

## Cuidados

Cada conta é contada uma vez só, pelo e-mail, e cada equipamento também, pelo nome do PC.

Quando falta um dado, o painel avisa: o mês aparece como "sem dado", e a conta sem setor ou o modelo sem preço ficam apontados.

Antes de mudar uma regra, anoto todas as medidas e comparo depois.

## Como ficou

Hoje dá para achar um colaborador pelo filtro e ver quanto cada setor custa. O histórico do mês se guarda sozinho.
