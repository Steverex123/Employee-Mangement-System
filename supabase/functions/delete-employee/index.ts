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
        headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
        },
    })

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

        const { employeeUuid } = await req.json()

        if (
            typeof employeeUuid !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(employeeUuid)
        ) {
            return jsonResponse({ error: 'Invalid employee ID.' }, 400)
        }

        if (employeeUuid === userData.user.id) {
            return jsonResponse({
                error: 'You cannot delete your own account.',
            }, 400)
        }

        const { data: employee, error: fetchError } = await adminClient
            .from('employees')
            .select('*')
            .eq('id', employeeUuid)
            .single()

        if (fetchError || !employee) {
            return jsonResponse({ error: 'Employee not found.' }, 404)
        }

        if (employee.role === 'Admin') {
            return jsonResponse({
                error: 'Admin accounts cannot be deleted through this action.',
            }, 403)
        }

        // Delete the employee profile first.
        const { error: profileDeleteError } = await adminClient
            .from('employees')
            .delete()
            .eq('id', employeeUuid)

        if (profileDeleteError) {
            return jsonResponse({
                error: `Unable to delete employee profile: ${profileDeleteError.message}`,
            }, 400)
        }

        // Delete the associated Supabase Auth account.
        const { error: authDeleteError } =
            await adminClient.auth.admin.deleteUser(employeeUuid)

        if (authDeleteError) {
            // Restore the employee profile if Auth deletion fails.
            const { error: restoreError } = await adminClient
                .from('employees')
                .insert(employee)

            return jsonResponse({
                error: restoreError
                    ? `Auth deletion failed and profile restoration also failed: ${restoreError.message}`
                    : `Unable to delete Supabase login: ${authDeleteError.message}`,
            }, 400)
        }

        return jsonResponse({
            success: true,
            message: 'Employee and login account deleted successfully.',
        })
    } catch (error) {
        return jsonResponse({
            error: error instanceof Error
                ? error.message
                : 'Unexpected server error.',
        }, 500)
    }
})