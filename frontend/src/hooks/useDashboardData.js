import { useEffect, useMemo, useState } from 'react'
import clientsService from '../services/clientsService'
import invoicesService from '../services/invoicesService'
import projectsService from '../services/projectsService'
import timeLogsService from '../services/timeLogsService'

export default function useDashboardData() {
  const [projects, setProjects] = useState([])
  const [clients, setClients] = useState([])
  const [logs, setLogs] = useState([])
  const [invoices, setInvoices] = useState([])

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      const [projectsData, clientsData, logsData, invoicesData] = await Promise.allSettled([
        projectsService.list(),
        clientsService.list(),
        timeLogsService.list(),
        invoicesService.list()
      ])

      if (!isMounted) return

      setProjects(projectsData.status === 'fulfilled' && Array.isArray(projectsData.value) ? projectsData.value : [])
      setClients(clientsData.status === 'fulfilled' && Array.isArray(clientsData.value) ? clientsData.value : [])
      setLogs(logsData.status === 'fulfilled' && Array.isArray(logsData.value) ? logsData.value : [])
      setInvoices(invoicesData.status === 'fulfilled' && Array.isArray(invoicesData.value) ? invoicesData.value : [])
    }

    load()

    return () => {
      isMounted = false
    }
  }, [])

  const metrics = useMemo(() => {
    const active = projects.filter(project => project.status === 'active').length
    const onHold = projects.filter(project => project.status === 'on-hold').length
    const completed = projects.filter(project => project.status === 'completed').length
    const totalHours = logs.reduce((sum, entry) => sum + Number(entry.hours || 0), 0)
    const paidAmount = invoices
      .filter(invoice => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0)
    const overdueCount = invoices.filter(invoice => invoice.status === 'overdue').length

    return {
      active,
      onHold,
      completed,
      totalHours,
      paidAmount,
      overdueCount
    }
  }, [projects, logs, invoices])

  return {
    projects,
    clients,
    logs,
    invoices,
    metrics
  }
}
