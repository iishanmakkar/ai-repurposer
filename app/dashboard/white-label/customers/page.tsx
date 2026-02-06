'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

export default function WhiteLabelCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([])
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    monthlyRevenue: 0,
    totalRevenue: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCustomers()
    loadStats()
  }, [])

  async function loadCustomers() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Get white label config
    const { data: config } = await supabase
      .from('white_label_configs')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!config) {
      setLoading(false)
      return
    }

    // Get customers
    const { data } = await supabase
      .from('white_label_customers')
      .select('*')
      .eq('config_id', config.id)
      .order('created_at', { ascending: false })

    setCustomers(data || [])
    setLoading(false)
  }

  async function loadStats() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: config } = await supabase
      .from('white_label_configs')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!config) return

    const { data: customers } = await supabase
      .from('white_label_customers')
      .select('*')
      .eq('config_id', config.id)

    if (!customers) return

    const activeCustomers = customers.filter(c => c.status === 'active')
    const monthlyRevenue = activeCustomers.reduce((sum, c) => sum + Number(c.monthly_revenue), 0)

    setStats({
      totalCustomers: customers.length,
      activeCustomers: activeCustomers.length,
      monthlyRevenue: monthlyRevenue,
      totalRevenue: monthlyRevenue * 12 // Rough estimate
    })
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Reseller Dashboard</h1>
        <p className="text-gray-600">
          Manage your white label customers and track revenue.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl p-6">
          <p className="text-blue-100 mb-1">Total Customers</p>
          <p className="text-4xl font-bold">{stats.totalCustomers}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl p-6">
          <p className="text-green-100 mb-1">Active Customers</p>
          <p className="text-4xl font-bold">{stats.activeCustomers}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl p-6">
          <p className="text-purple-100 mb-1">Monthly Revenue</p>
          <p className="text-4xl font-bold">₹{stats.monthlyRevenue.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl p-6">
          <p className="text-orange-100 mb-1">Annual Revenue</p>
          <p className="text-4xl font-bold">₹{stats.totalRevenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold">Customers</h2>
        </div>

        {customers.length === 0 ? (
          <div className="p-12 text-center text-gray-600">
            <p className="text-xl mb-2">No customers yet</p>
            <p className="text-sm">Customers will appear here when they sign up through your white-labeled platform</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Customer</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Plan</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Revenue/Month</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium">{customer.customer_name || 'N/A'}</p>
                        <p className="text-sm text-gray-600">{customer.customer_email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="capitalize">{customer.plan}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        customer.status === 'active' 
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      ₹{Number(customer.monthly_revenue).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(customer.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* How it Works */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-800 mb-3">📘 How White Label Works</h3>
        <ol className="space-y-2 text-sm text-blue-700">
          <li>1. Configure your branding and custom domain</li>
          <li>2. Share your white-labeled platform with customers</li>
          <li>3. Customers sign up and use the platform under your brand</li>
          <li>4. Track customers and revenue in this dashboard</li>
          <li>5. We handle all technical infrastructure and support</li>
        </ol>
      </div>
    </div>
  )
}