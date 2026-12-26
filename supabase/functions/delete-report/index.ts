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

        const { reportId } = await req.json()

        if (
            typeof reportId !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId)
        ) {
            return jsonResponse({ error: 'Invalid report ID.' }, 400)
        }

        const { error: deleteError } = await adminClient
            .from('ai_issue_reports')
            .delete()
            .eq('id', reportId)

        if (deleteError) {
            return jsonResponse({
                error: `Unable to delete report: ${deleteError.message}`,
            }, 400)
        }

        return jsonResponse({
            success: true,
            message: 'Report deleted successfully.',
        })
    } catch (error) {
        return jsonResponse({
            error: error instanceof Error
                ? error.message
                : 'Unexpected server error.',
        }, 500)
    }
})
