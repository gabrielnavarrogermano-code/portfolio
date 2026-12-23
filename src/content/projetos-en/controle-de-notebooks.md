---
title: Microsoft 365 Licenses, Security and Costs
summary: A dashboard that shows, in one place, who uses which license, which devices are not yet secure and how much it costs, with a history that builds itself every month.
before: Each employee looked up one by one in 365 Admin, with no record of antivirus, LAPS or license costs.
after: Five tabs, licenses, costs, devices, security and month-by-month evolution, plus a snapshot of the base saved automatically on the 1st of every month.
kind: Extraction and Cleaning
tools: [Microsoft 365, Excel, Power BI, Power Automate]
order: 1
demo: notebooks
cover: ../../assets/projetos/notebooks-licencas.png
coverHover: ../../assets/projetos/notebooks-seguranca.png
context: IT internship · Hebe's Life Science
---

## The problem

To find out someone's license and whether their computer was secure, you had to open 365 Admin and look people up one by one. Antivirus, LAPS and cost per department were not recorded anywhere.

## What I did

I extracted the Microsoft 365 base into Excel. License and device prices live on a sheet of their own, so a price change is one cell.

In Power BI, I built five tabs: licenses, costs, devices, security and evolution.

On the 1st of every month, a Power Automate flow saves a snapshot of the spreadsheet and emails me. Those snapshots are how the dashboard shows what changed from one month to the next. I export the summary to PDF.

## Care taken

Each account is counted only once, by email, and so is each device, by PC name.

When data is missing, the dashboard says so: the month shows as "no data", and accounts without a department or models without a price are flagged.

Before changing a rule, I note down every measure and compare them afterwards.

## How it turned out

Now you can find an employee with the filter and see how much each department costs. The month's history saves itself.
