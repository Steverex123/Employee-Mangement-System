import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

function generatePassword() {
  const characters =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'

  const randomValues = new Uint8Array(20)
  crypto.getRandomValues(randomValues)

  return Array.from(
    randomValues,
    value => characters[value % characters.length]
  ).join('')
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const authHeader = req.headers.get('Authorization')

    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Authentication required.' }, 401)
    }

    const token = authHeader.replace('Bearer ', '')

    const authClient = createClient(supabaseUrl, anonKey)

    const { data: userData, error: userError } =
      await authClient.auth.getUser(token)

    if (userError || !userData.user) {
      return jsonResponse({ error: 'Invalid session.' }, 401)
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    const { data: admin, error: adminError } = await adminClient
      .from('employees')
      .select('role')
      .eq('id', userData.user.id)
      .single()

    if (adminError || admin?.role !== 'Admin') {
      return jsonResponse({ error: 'Admin access required.' }, 403)
    }

    const {
      employeeId,
      fullName,
      department,
      position,
      password,
    } = await req.json()

    const cleanPassword = String(password || '')

    if (cleanPassword.length < 8) {
      return jsonResponse({
        error: 'Password must be at least 8 characters.',
      }, 400)
    }

    const cleanId = String(employeeId || '').trim()
    const cleanName = String(fullName || '').trim()
    const cleanDepartment = String(department || '').trim()
    const cleanPosition = String(position || '').trim()

    if (
      !/^[a-zA-Z0-9_-]{2,30}$/.test(cleanId) ||
      !cleanName ||
      !cleanDepartment ||
      !cleanPosition
    ) {
      return jsonResponse({ error: 'Please provide valid employee details.' }, 400)
    }

    const { data: existingEmployee } = await adminClient
      .from('employees')
      .select('id')
      .ilike('employee_id', cleanId)
      .maybeSingle()

    if (existingEmployee) {
      return jsonResponse({ error: 'This Employee ID already exists.' }, 409)
    }

    const email = `${cleanId.toLowerCase()}@nexoralabs.com`

    const { data: authData, error: createAuthError } =
      await adminClient.auth.admin.createUser({
        email,
        password: cleanPassword,
        email_confirm: true,
        user_metadata: {
          full_name: cleanName,
          employee_id: cleanId,
        },
      })

    if (createAuthError || !authData.user) {
      return jsonResponse({
        success: true,
        employee,
      })
    }

    const { data: employee, error: insertError } = await adminClient
      .from('employees')
      .insert({
        id: authData.user.id,
        employee_id: cleanId,
        full_name: cleanName,
        department: cleanDepartment,
        position: cleanPosition,
        role: 'Employee',
        status: 'Inactive',
      })
      .select()
      .single()

    if (insertError) {
      await adminClient.auth.admin.deleteUser(authData.user.id)

      return jsonResponse({
        error: `Employee profile could not be created: ${insertError.message}`,
      }, 400)
    }

    return jsonResponse({
      success: true,
      employee,
      password,
    })
  } catch (error) {
    return jsonResponse({
      error: error instanceof Error ? error.message : 'Unexpected server error.',
    }, 500)
  }
})