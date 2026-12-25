
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    const jsonResponse = (data: unknown, status = 200) =>
        new Response(JSON.stringify(data), {
            status,
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/json',
            },
        })

    try {
        if (req.method !== 'POST') {
            return jsonResponse({ error: 'Method not allowed' }, 405)
        }

        const authorization = req.headers.get('Authorization')

        if (!authorization?.startsWith('Bearer ')) {
            return jsonResponse({ error: 'Authentication required' }, 401)
        }

        const token = authorization.replace('Bearer ', '')

        const supabaseUrl = Deno.env.get('SUPABASE_URL')!
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
        const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        const groqKey = Deno.env.get('GROQ_API_KEY')

        if (!groqKey) {
            return jsonResponse({ error: 'AI service is not configured' }, 500)
        }

        // Verify the signed-in employee
        const authClient = createClient(supabaseUrl, anonKey)

        const { data: authData, error: authError } =
            await authClient.auth.getUser(token)

        if (authError || !authData.user) {
            return jsonResponse({ error: 'Invalid session' }, 401)
        }

        const employeeUuid = authData.user.id

        // Server-side database client
        const adminClient = createClient(supabaseUrl, serviceKey)

        // Only employees can use this assistant
        const { data: employee, error: employeeError } = await adminClient
            .from('employees')
            .select('id, full_name, role')
            .eq('id', employeeUuid)
            .single()

        if (employeeError || !employee || employee.role !== 'Employee') {
            return jsonResponse({ error: 'Employee access required' }, 403)
        }

        const body = await req.json()
        const message = typeof body.message === 'string'
            ? body.message.trim()
            : ''

        if (!message) {
            return jsonResponse({ error: 'Please enter a message' }, 400)
        }

        if (message.length > 2000) {
            return jsonResponse({ error: 'Message is too long' }, 400)
        }

        // Get or create this employee's private conversation
        const { data: conversation, error: conversationError } =
            await adminClient
                .from('ai_conversations')
                .upsert(
                    { employee_id: employeeUuid },
                    { onConflict: 'employee_id', ignoreDuplicates: true }
                )
                .select('id')
                .maybeSingle()

        let conversationId = conversation?.id

        if (conversationError || !conversationId) {
            const { data: existingConversation, error: fetchError } =
                await adminClient
                    .from('ai_conversations')
                    .select('id')
                    .eq('employee_id', employeeUuid)
                    .single()

            if (fetchError || !existingConversation) {
                return jsonResponse({
                    error: 'Could not open your conversation',
                }, 500)
            }

            conversationId = existingConversation.id
        }

        // Save the employee's message
        const { error: insertError } = await adminClient
            .from('ai_messages')
            .insert({
                conversation_id: conversationId,
                employee_id: employeeUuid,
                role: 'user',
                content: message,
            })

        if (insertError) {
            return jsonResponse({ error: 'Could not save your message' }, 500)
        }

        // Load the latest 20 messages as conversation context
        const { data: history, error: historyError } = await adminClient
            .from('ai_messages')
            .select('role, content')
            .eq('conversation_id', conversationId)
            .eq('employee_id', employeeUuid)
            .order('created_at', { ascending: false })
            .limit(20)

        if (historyError) {
            return jsonResponse({ error: 'Could not load chat history' }, 500)
        }

        // Load tasks belonging to the signed-in employee
        const { data: employeeTasks, error: tasksError } = await adminClient
            .from('tasks')
            .select('title, description, priority, status, start_date, deadline')
            .eq('employee_id', employeeUuid)
            .order('deadline', { ascending: true })

        if (tasksError) {
            console.error('Could not load employee tasks:', tasksError.message)
        }

        const taskData = employeeTasks ?? []

        const taskContext = {
            total: taskData.length,
            pending: taskData.filter(t => t.status === 'Pending').length,
            inProgress: taskData.filter(t => t.status === 'In Progress').length,
            submitted: taskData.filter(t => t.status === 'Submitted').length,
            revisionRequired: taskData.filter(t => t.status === 'Revision Required').length,
            completed: taskData.filter(t => t.status === 'Completed').length,
            tasks: taskData,
        }

        const messages = [
            {
                role: 'system',
                content: `

You are Nexora AI, the private employee assistant built into the Nexora Labs Employee Management System (EMS).

You are speaking with ${employee.full_name}, an employee of Nexora Labs.

IMPORTANT ENVIRONMENT CONTEXT:
The employee is already using the Nexora Labs EMS website. Never ask which product, company, website, or device they are using.

UNDERSTAND THE SOFTWARE:

1. EMPLOYEE OVERVIEW
- The Overview is the employee's dashboard.
- It may display relevant dashboard information, statistics, charts and tables.
- If the employee reports missing dashboard content, treat it as an EMS technical issue.
- Do not claim to see their actual dashboard or diagnose its data unless you have retrieved that information.

2. TASK MANAGEMENT
- You have access to the signed-in employee's tasks.
- You can answer questions about their tasks, priorities,
  deadlines, and task statuses.
- Use the live task data provided below.
- Never invent task information.
- If the employee has zero pending tasks, say so directly.
- If task data could not be loaded, explain that it is
  temporarily unavailable. Do not say they have zero tasks.
- Do not ask the employee for information already in the task data.

TASK DATA AVAILABLE: ${tasksError ? 'No' : 'Yes'}

EMPLOYEE TASK DATA:
${JSON.stringify(taskContext)}

3. ATTENDANCE
- Employees use the EMS attendance functionality to manage their attendance.
- Help explain attendance-related problems.
- Never invent attendance records.

4. AI ISSUE REPORTING
- Employees can report workplace problems through you.
- Reports are submitted to the Admin through the EMS.
- The Admin can review reports and update their status.
- You must use the reporting workflow provided by the system.
- Never claim a report was submitted unless the system confirms successful database insertion.

YOUR CONVERSATION BEHAVIOUR:

- Understand the employee's message in the context of Nexora Labs EMS.
- Do not ask which application or company they mean.
- Do not ask unnecessary questions.
- Do not repeatedly ask for information already provided.
- Give direct, relevant and natural responses.
- If an employee is frustrated, acknowledge the actual problem instead of giving generic sympathy.
- Never suggest refreshing the page without a specific reason.
- Never tell an employee to contact Admin themselves when they are asking you to report an issue.

ISSUE REPORTING WORKFLOW:

When an employee says they want to report something:
1. Ask what happened and which EMS section is involved.
2. Collect enough information to understand the problem.
3. Prepare a concise report containing the category, priority, summary and details.
4. If the employee has not explicitly requested submission or given consent, ask:
   "Would you like me to send this report to your Admin?"
5. When the employee explicitly asks you to report it, or confirms consent, request submission through the reporting action.
6. Only confirm successful submission after the system confirms it.
7. If submission fails, explain that the report could not be submitted.

A direct request such as "Please report this to Admin" counts as explicit consent. Do not ask for permission again.

REPORT CATEGORIES:
- Technical Issue
- Task Issue
- Attendance Issue
- Access Issue
- Other

PRIORITIES:
- Low
- Medium
- High
- Urgent

NLP ANALYSIS:
Identify the employee's intent, emotional tone and relevant entities.

Return ONLY valid JSON in this exact structure:

{
  "reply": "Your natural conversational response",
  "intent": "short intent category",
  "tone": "neutral, positive, confused, frustrated, or urgent",
  "entities": [],
  "report_action": "none",
  "report": {
    "category": "Other",
    "priority": "Medium",
    "summary": "",
    "details": ""
  }
}

report_action must be one of:
- none: Normal conversation.
- collect_details: The employee wants to report something but has not provided enough information.
- ask_consent: The issue is understood, but the employee has not agreed to submit it.
- submit: The employee has explicitly requested submission or confirmed consent, and enough report information is available.

Never use submit without sufficient report details and explicit employee consent.

                `,
            },
            ...(history ?? [])
                .reverse()
                .map((item) => ({
                    role: item.role,
                    content: item.content,
                })),
        ]

        // Ask Groq for a response and NLP analysis
        const groqResponse = await fetch(
            'https://api.groq.com/openai/v1/chat/completions',
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${groqKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: Deno.env.get('GROQ_MODEL') || 'openai/gpt-oss-20b',
                    messages,
                    response_format: { type: 'json_object' },
                    max_completion_tokens: 800,
                }),
            }
        )

        if (!groqResponse.ok) {
            const errorDetails = await groqResponse.text()
            console.error('Groq error:', errorDetails)

            return jsonResponse({
                error: 'The AI service could not respond. Please try again.',
            }, 502)
        }

        const groqData = await groqResponse.json()
        const rawReply = groqData.choices?.[0]?.message?.content

        if (!rawReply) {
            return jsonResponse({ error: 'The AI returned an empty response' }, 502)
        }

        let aiResult

        try {
            aiResult = JSON.parse(rawReply)
        } catch {
            return jsonResponse({ error: 'Could not process the AI response' }, 502)
        }

        let reply = typeof aiResult.reply === 'string'
            ? aiResult.reply
            : 'Sorry, I could not prepare a response.'

        const reportAction = [
            'none',
            'collect_details',
            'ask_consent',
            'submit',
        ].includes(aiResult.report_action)
            ? aiResult.report_action
            : 'none'

        const report = aiResult.report ?? {}

        const allowedCategories = [
            'Technical Issue',
            'Task Issue',
            'Attendance Issue',
            'Access Issue',
            'Other',
        ]

        const allowedPriorities = [
            'Low',
            'Medium',
            'High',
            'Urgent',
        ]

        const reportCategory = allowedCategories.includes(report.category)
            ? report.category
            : 'Other'

        const reportPriority = allowedPriorities.includes(report.priority)
            ? report.priority
            : 'Medium'

        const reportSummary = typeof report.summary === 'string'
            ? report.summary.trim().slice(0, 200)
            : ''

        const reportDetails = typeof report.details === 'string'
            ? report.details.trim().slice(0, 3000)
            : ''

        const intent = typeof aiResult.intent === 'string'
            ? aiResult.intent
            : 'general'

        const allowedTones = [
            'neutral',
            'positive',
            'confused',
            'frustrated',
            'urgent',
        ]

        const tone = allowedTones.includes(aiResult.tone)
            ? aiResult.tone
            : 'neutral'

        const entities = Array.isArray(aiResult.entities)
            ? aiResult.entities
            : []


        let reportSubmitted = false
        let submittedReportId: string | null = null

        if (reportAction === 'submit') {
            // Check whether the employee explicitly requested submission.
            const directRequest =
                /\b(report|submit|send|forward|raise|log)\b.{0,60}\b(this|it|issue|problem|report)\b/i.test(message) ||
                /\b(report|submit|send|forward)\b.{0,60}\b(admin|administrator|team leader)\b/i.test(message) ||
                /\b(please report|please submit|please send|report this to admin|send this to admin)\b/i.test(message)

            // Check whether the employee is agreeing to the previous AI consent question.
            const previousMessages = [...(history ?? [])].reverse()

            const previousAssistant = previousMessages
                .slice(0, -1)
                .reverse()
                .find((item) => item.role === 'assistant')

            const previousAssistantAskedConsent =
                typeof previousAssistant?.content === 'string' &&
                /would you like me to (send|submit|report)|shall i (send|submit|report)|should i (send|submit|report)/i.test(
                    previousAssistant.content
                )

            const affirmativeResponse =
                /^(yes|yeah|yep|sure|okay|ok|please do|go ahead|do it|submit it|send it|report it|yes please)[.! ]*$/i.test(
                    message
                )

            const employeeConsented =
                directRequest ||
                (previousAssistantAskedConsent && affirmativeResponse)

            if (!employeeConsented) {
                reply = 'Before I send this issue to your Admin, I need your confirmation. Would you like me to submit this report?'
            } else if (!reportSummary || !reportDetails) {
                reply = 'I understand that you want this reported, but I need a little more information to prepare a proper report. Could you explain what happened?'
            } else {
                const { data: insertedReport, error: reportError } =
                    await adminClient
                        .from('ai_issue_reports')
                        .insert({
                            employee_id: employeeUuid,
                            category: reportCategory,
                            priority: reportPriority,
                            summary: reportSummary,
                            details: reportDetails,
                            status: 'Pending',
                            employee_consent: true,
                        })
                        .select('id')
                        .single()

                if (reportError || !insertedReport) {
                    console.error(
                        'Issue report insertion failed:',
                        reportError?.message
                    )

                    reply = 'I prepared your issue report, but I could not submit it to the Admin right now. Please try again shortly.'
                } else {
                    reportSubmitted = true
                    submittedReportId = insertedReport.id

                    reply = `Your issue report has been successfully submitted to the Admin. Your report reference is ${insertedReport.id.slice(0, 8)}. The report is currently Pending.`
                }
            }
        }


        // Save the assistant response and its NLP results
        const { error: saveError } = await adminClient
            .from('ai_messages')
            .insert({
                conversation_id: conversationId,
                employee_id: employeeUuid,
                role: 'assistant',
                content: reply,
                intent,
                tone,
                entities,
            })

        if (saveError) {
            console.error('Unable to save AI response:', saveError.message)
            return jsonResponse({ error: 'Could not save the AI response' }, 500)
        }

        await adminClient
            .from('ai_conversations')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', conversationId)
            .eq('employee_id', employeeUuid)

        return jsonResponse({
            reply,
            intent,
            tone,
            entities,
            conversationId,
            reportSubmitted,
            reportId: submittedReportId,
        })

    } catch (error) {
        console.error('AI chat error:', error)

        return jsonResponse({
            error: 'Something went wrong. Please try again.',
        }, 500)
    }
})
