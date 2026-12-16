/* Help Center guides, for everyone. Each person only sees what their role can use.
   Each guide: id, t (title), s (one line under the title), intro, steps [[step title, text, picture, who]], tips, see (related guide ids).
   who lists the roles that see a guide, step or tip ([text, who]): o Owner, a Admin, k Clerk, c Crew. Left out means everyone.
   alt: { c: { t, s, intro } } swaps the words for one role. ro: 'k' shows a note that this role can look but not change.
   {{id}} links to another guide; the link drops out for anyone who can't see that guide.
   Each topic is explained in one place. Other guides link to it instead of repeating it.
   Pictures live in help/img and use made-up customers and crew only. Text may use <b>. */
window.RP_HELP = {
  groups: [
    { t: 'Getting Started', ids: ['nav', 'flow'] },
    { t: 'Troubleshooting', ids: ['fix'] },
    { t: 'Customers and Jobs', alt: { c: 'Jobs' }, ids: ['cust', 'job', 'tasks', 'reports', 'portal', 'plan'] },
    { t: 'Money', ids: ['bill', 'pay', 'books'] },
    { t: 'Services and Stock', alt: { c: 'Inventory' }, ids: ['svc', 'pb', 'stock'] },
    { t: 'Team', ids: ['team', 'roles', 'time'] },
    { t: 'Settings and Data', ids: ['settings', 'exports'] }
  ],
  guides: {
    nav: {
      t: 'Getting Around the App', s: 'The tabs, the top buttons and how records open',
      intro: 'Everything in the app lives under four tabs at the bottom. Records like jobs, invoices and customers open as a card that slides up over the screen.',
      alt: { c: { intro: 'Everything in the app lives under four tabs at the bottom. Jobs open as a card that slides up over the screen.' } },
      steps: [
        ['The four tabs', '<b>Home</b> is today at a glance. <b>Calendar</b> shows jobs, tasks and due dates by day. <b>Work</b> holds every job and invoice. <b>Directory</b> holds customers, services and inventory.', 'nav-tabs', 'oak'],
        ['The four tabs', '<b>Home</b> is today at a glance. <b>Calendar</b> shows jobs and tasks by day. <b>Work</b> holds every job. <b>Directory</b> holds the inventory.', 'nav-tabs', 'c'],
        ['Home', 'The top of Home shows jobs today, money owed to you and how many things are on the To Buy list. Tap any number to open that list. Below it are new requests, today’s jobs, your tasks, money owed and the shopping list.', 'nav-home', 'oak'],
        ['Home', 'The top of Home shows jobs today and how many things are on the To Buy list. Tap either number to open that list. Below it are your time card, today’s jobs, your tasks and the shopping list.', 'nav-home-crew', 'c'],
        ['Search, Cart and Settings', 'The three buttons at the top right are always there. The magnifying glass searches the whole app. The cart opens the shopping list. The gear opens Settings, where this Help Center lives.', 'nav-top'],
        ['Search the whole app', 'Tap the magnifying glass. Search opens as its own page with the box pinned to the top of the screen, and results show underneath it. Type a name, phone number, street, invoice number or part. Every matching customer, job, invoice, service and stock item shows as you type. Tap <b>Search</b> on the keyboard to put it away and see the whole list. Tap a result to open it, which leaves Search. The small x inside the box clears it, and the <b>X</b> beside the box closes Search.', 'nav-search', 'oak'],
        ['Search the whole app', 'Tap the magnifying glass. Search opens as its own page with the box pinned to the top of the screen. Type a job, street or part, and every matching job and stock item shows as you type. Tap a result to open it. The <b>X</b> beside the box closes Search.', '', 'c'],
        ['Work: jobs and invoices', 'Switch between <b>Jobs</b> and <b>Invoices</b> at the top. The search box sits right under that switch and finds a job by customer, title or address. The chips under it filter by status, and <b>Today</b> shows every job on today’s date. Today, Requests and In Progress show how many jobs are in each. <b>Invoices</b> opens on <b>Unpaid</b>. Long lists show the newest 60 and add more as you scroll.', 'nav-work', 'oak'],
        ['Work: every job', 'Work lists every job. The search box at the top finds a job by customer, title or address. The chips under it filter by status, and <b>Today</b> shows every job on today’s date. Today, Requests and In Progress show how many jobs are in each. Long lists show the newest 60 and add more as you scroll.', 'nav-work-crew', 'c'],
        ['Directory', 'Switch between <b>Customers</b>, <b>Services</b> and <b>Inventory</b>. The blue button at the top right always adds a new one of whatever you are looking at.', 'nav-dir', 'oak'],
        ['Directory', 'Directory opens on <b>Inventory</b>: what’s on the truck and in the shop. {{stock}}', '', 'c'],
        ['Records open as cards', 'Tap a job, invoice or customer and it slides up. The <b>X</b> at the top right closes it. When one card opens another, a back arrow appears at the top left.', 'nav-sheet', 'oak'],
        ['Jobs open as cards', 'Tap a job and it slides up. The <b>X</b> at the top right closes it. When one card opens another, a back arrow appears at the top left.', 'nav-sheet', 'c'],
        ['Save and Close', 'Every record ends with a <b>Save and Close</b> bar pinned to the bottom of the screen. Most changes save the moment you make them, and this button saves anything you typed and closes the card. Pages you only look at, like reports, lists and Settings, end with a <b>Close</b> bar in the same spot.', 'nav-save']
      ],
      tips: ['Put the app on your Home Screen: in Safari tap Share, then Add to Home Screen. It opens like an app and works with no signal.', 'Something looks out of date? Pull down on any page. {{fix-old}}', 'To delete a small row, like a task or a material, start on its right side and slide it all the way to the left, then tap Delete. Tap Undo if it was a mistake. On a computer, use the × instead.', ['Bigger deletes, like a job or an invoice, ask first: Cancel on the left, Delete on the right.', 'oak']],
      see: ['flow', 'settings']
    },
    flow: {
      t: 'A Job From Start to Finish', s: 'Customer, job, estimate, work, invoice, paid',
      intro: 'This is the whole path for a typical job. Each step links to its own guide when you want more detail.',
      alt: { c: { s: 'Head out, do the work, finish up', intro: 'This is the path for a typical job once it’s on the list. The office takes care of the estimate, the invoice and getting paid. Each step links to its own guide when you want more detail.' } },
      steps: [
        ['Add the customer', 'Directory, Customers, <b>New Customer</b>. Or skip this and add them right inside the new job. {{cust}}', 'cust-new', 'oak'],
        ['Create the job', 'Work, <b>New Job</b>. Pick the service, the customer and the date. The service fills in the tasks, materials and price. {{job}}', 'job-form-svc', 'oa'],
        ['The job and the work', 'The owner or Admin makes the job, and the crew does the work and marks it complete. Open it from Work any time to see where it stands. {{job}}', '', 'k'],
        ['Open the job', 'Tap it under Today’s Jobs on Home, or find it in <b>Work</b>. {{job}}', 'nav-work-crew', 'c'],
        ['Send an estimate (optional)', 'In the job, under Estimate and Invoice, tap <b>+ Estimate</b>. Skip it for small jobs and tap <b>+ Invoice</b> later instead. {{bill}}', 'bill-start', 'oak'],
        ['Customer approves', 'Open the estimate, tap <b>Approved</b>, then <b>Convert to Invoice</b>. {{bill}}', 'bill-approve', 'oak'],
        ['Head out', 'On the job’s Customer card, <b>On My Way</b> texts the customer when you’ll get there. <b>Directions</b> opens Maps. {{job}}', 'job-contact', 'oac'],
        ['Arrive and do the work', 'Set the status to <b>In Progress</b> when you get there. Check off tasks and mark materials used as you go. {{tasks}}', 'job-status', 'oac'],
        ['Take photos', 'Tap <b>Add Photos</b> at the bottom of the job. They go on the completion report. {{reports}}', 'rep-photos', 'c'],
        ['Finish and invoice', 'Tap <b>Complete and Invoice</b> at the bottom of the job. The job is marked Completed and the invoice opens. {{bill}}', 'bill-complete', 'oa'],
        ['Make the invoice', 'When the job shows Completed, open it and tap <b>+ Invoice</b> under Estimate and Invoice. {{bill}}', 'bill-start', 'k'],
        ['Finish up', 'Tap <b>Mark Job Complete</b> at the bottom of the job. The office sends the invoice from there.', 'job-done-crew', 'c'],
        ['Share it', 'On the invoice, tap <b>Share with Customer</b>, then <b>Invoice</b>. It goes by email as a PDF, or by text with a link to see it and pay. {{portal}}', 'pay-share', 'oak'],
        ['Get paid', 'When the money comes in, open the invoice and tap <b>Paid in Full</b>, or record a part payment. Card payments through Square mark themselves paid. {{pay}}', 'pay-full', 'oak'],
        ['Done', 'The job shows Completed and the invoice shows Paid. Nothing else to do.', 'job-list', 'oak']
      ],
      see: ['job', 'bill', 'pay']
    },
    cust: {
      t: 'Add a New Customer', s: 'By hand, from iPhone Contacts, or many at once', who: 'oak',
      intro: 'Customers hold the name, phone, email and address that print on estimates and invoices. Every job you do for them shows on their record.',
      steps: [
        ['Open Customers', 'Tap <b>Directory</b>, then <b>Customers</b>, then <b>New Customer</b> at the top right.', 'cust-new'],
        ['Fill in their details', 'Only the name is required. Add a phone and email so you can text or email them paperwork. <b>Use iPhone Contact</b> fills everything in from a contact on your phone. Notes are for you, like gate codes or pets.', 'cust-form'],
        ['Save', 'Tap <b>Save</b>. Their record opens on the <b>Customer Profile</b>: phone, email, address and notes, with Call, Text, Email and Directions. <b>Edit</b> is at the top right of the card.', 'cust-record'],
        ['Open and past work', 'Under the profile, <b>Open Jobs and Owed</b> lists jobs not finished yet, invoices they still owe and estimates waiting on them. <b>New Job for This Customer</b> is at the bottom of that card. <b>Past Jobs and Payments</b> below it lists finished jobs and paid invoices.', 'cust-open'],
        ['Bring in many at once', 'Tap <b>Import Contacts</b> under the search box on Customers to pick several people from your phone’s contacts in one go.', 'cust-import']
      ],
      tips: [['You can also add a new customer while making a job: pick New Customer instead of Existing.', 'oa'], 'People who ask for a free quote on your website are saved to Customers by themselves, with the name, phone and email they gave. If a customer with that name is already saved, the request goes on their record instead.', 'Did another customer send them? Fill in Referred By, and that customer earns a thank-you. {{plan}}'],
      see: ['job', 'plan']
    },
    job: {
      t: 'Create and Schedule a Job', s: 'New jobs, the job page, On My Way and requests', ro: 'k',
      intro: 'A job is one visit or project for one customer. It holds the schedule, tasks, materials, photos, the estimate and the invoice.',
      alt: { c: { t: 'Jobs', s: 'New jobs, the job page and On My Way', intro: 'A job is one visit or project for one customer. It holds the schedule, the tasks, the materials and the photos.' },
             k: { t: 'Jobs', s: 'What’s on a job and where it stands' } },
      steps: [
        ['Start a new job', 'Tap <b>Work</b>, then <b>New Job</b>. You can also tap a day in the Calendar, or New Job for This Customer on a customer.', 'job-new', 'oa'],
        ['Start a new job', 'Tap <b>Work</b>, then <b>New Job</b>, or tap a day in the Calendar.', 'job-new', 'c'],
        ['Pick the service', 'The Service box works like the Customer box. <b>Existing</b> lists your saved services. Type to narrow the list, like water heater, and tap one. Its tasks, materials and price come with it. <b>New Service</b> adds a service with its name, price and hours, and saves it to your Services for next time.', 'job-form-svc', 'oa'],
        ['One-time work', 'For a quick task you won’t do again, like cleaning the filter behind a showerhead, tap <b>One-Time</b>. Type a short description, and a price if you know it. It goes on this job only, becomes its task, and the price goes on the invoice. It is not saved as a service.', 'job-form-once', 'oa'],
        ['Pick the customer', 'Choose an <b>Existing</b> customer or add a <b>New Customer</b> right there.', 'job-form-cust', 'oac'],
        ['Address and date', 'These are on the <b>Job Details</b> card. The address fills in from the customer. Change it if the job is somewhere else. Leave the date blank if it is not scheduled yet. Tapping the date fills in 8:00 AM, and an end date fills in 5:00 PM; change either one if you need to. Check <b>Urgent</b> to flag it. <b>More Details</b> has the end time, crew and description.', 'job-form-when', 'oac'],
        ['Save, then set the status', 'Tap <b>Save</b> and the job opens. Use the status menu on the right of the <b>Job Details</b> card: <b>New Request</b>, <b>Scheduled</b>, <b>In Progress</b>, <b>Completed</b> or <b>Cancelled</b>. In Progress stamps the time you arrived. Picking Scheduled on a job with no date asks for the date first, with today at 8:00 AM filled in.', 'job-status', 'oac'],
        ['The Job Details card', 'A job opens on <b>Job Details</b>: the service with the status menu beside it, then the job address and the job date. A saved service shows in blue; tap it to open that service. One-time work and website requests show as plain text. <b>Edit</b> is at the top right of the card. <b>Add Another Service</b> at the bottom adds another service’s tasks and materials.', 'job-details', 'oa'],
        ['The Job Details card', 'A job opens on <b>Job Details</b>: the service with the status menu beside it, then the job address and the job date.', '', 'kc'],
        ['The Customer card', 'Under Job Details are Call, Text, <b>On My Way</b> and Directions. <b>Share with Customer</b> under them opens one page with everything you can send for the job. {{portal}}', 'job-contact'],
        ['On My Way', 'Pick about how long until you get there, from 5 minutes to an hour. <b>Text Customer</b> opens the message ready to send, and the Customer Portal shows the same arrival time. The app doesn’t use your location. When you’re ready to drive, tap <b>Directions</b> and your Maps app opens.', 'job-omw', 'oac'],
        ['Going on a different day', 'If the job is set for another day, like the 15th when it’s the 13th, On My Way and Directions first show the date in red and ask about moving it. <b>Yes, Move to Today</b> moves the job to today at the current time. <b>No, Keep</b> leaves the date alone. Either way, On My Way or Maps opens next.', 'job-omw-day', 'oac'],
        ['Website requests', 'Requests from your website, like Get a Free Quote, land on Home under <b>New Requests</b> and send you a notification. The person is saved to Customers by themselves. Open the request, call them, then set a date to make it Scheduled.', 'job-requests', 'oa']
      ],
      tips: ['A job with a date shows on the Calendar and in Today’s Jobs on Home.', ['Cancelled jobs stay on record. Change the status back any time.', 'oac']],
      see: ['tasks', 'portal', 'bill', 'flow']
    },
    tasks: {
      t: 'Tasks and Checklists', s: 'Job checklists and to-dos for you or the crew',
      intro: 'There are two kinds of tasks. Each job has its own checklist of work steps. Separately, you can make to-do tasks for yourself or anyone on the team, with a due date and a phone reminder.',
      steps: [
        ['A job’s checklist', 'Open a job and scroll to <b>Tasks</b>. Tap the box as each step is done. The count shows how far along the job is. The X removes a step.', 'task-job', 'oac'],
        ['Add steps to a job', 'Type a step under <b>Add a Task</b> and tap Add. To add a whole service’s list at once, use <b>Add Another Service</b> on the Job Details card. {{job}}', 'task-add', 'oa'],
        ['Add steps to a job', 'Type a step under <b>Add a Task</b> and tap Add.', 'task-add', 'c'],
        ['Make a to-do', 'On Home, tap <b>+ New Task</b> next to Tasks Due. You can also add one from the Calendar.', 'task-home'],
        ['Who and when', 'Write what needs doing, choose who it is for in <b>Assign To</b>, and set the deadline. The person gets a notification on their phone.', 'task-form'],
        ['Reminder, place and cart', 'Turn on <b>Send a Reminder Alert</b> to get a phone alert at a set time. Add where it happens, and <b>Attach the Shopping Cart</b> so they can open the cart right from the task.', 'task-remind']
      ],
      tips: ['Tasks due today show on Home. All tasks show on the Calendar on their due date.', 'Tap a task’s box to mark it done. It stays on the Calendar as done for that day.'],
      see: ['job']
    },
    reports: {
      t: 'Reports and Photos', s: 'Job photos, and progress and completion reports',
      intro: 'A completion report shows the customer what was done, with the tasks, parts and your photos. A progress report does the same partway through a bigger job.',
      steps: [
        ['Take photos', 'At the bottom of the job, tap <b>Add Photos</b> on the Photos card. Turn the phone sideways. They print on the completion report, 3 to a page.', 'rep-photos', 'oac'],
        ['Make the report', 'On the job’s Customer card, tap <b>Share with Customer</b>, then <b>Completion Report</b>. While tasks are still open, <b>Progress Report</b> is there too.', 'rep-buttons'],
        ['Check and send it', 'The report fills itself in from the job. Tap <b>Share</b> to send the PDF, <b>Copy as Text</b> for a message, or <b>Save to Customer Portal</b> so the customer sees it there too.', 'rep-view']
      ],
      tips: ['Photos are deleted from the app after midnight on the day the report is sent, to save space. The PDF keeps them.', ['The warranty note printed on reports is in Settings, Invoices and Estimates.', 'o']],
      see: ['portal']
    },
    portal: {
      t: 'Share with the Customer', s: 'The share page and the Customer Portal',
      intro: 'Everything you send a customer goes out from one page, the same from a job, an estimate or an invoice. The Customer Portal is one private page per job where the customer can follow the job, see the paperwork and pay. It updates itself, so you only send the link once.',
      alt: { c: { intro: 'Everything you send a customer goes out from one page on the job. The office sends the estimate and the invoice.' } },
      steps: [
        ['Open the share page', 'Tap <b>Share with Customer</b> on the Customer card of a job, an estimate or an invoice. The page lists everything you can send for that job.', 'share-open', 'oak'],
        ['Open the share page', 'Tap <b>Share with Customer</b> on the job’s Customer card.', 'job-contact', 'c'],
        ['What you can send', '<b>Customer Portal</b>: the live link. <b>Estimate</b> and <b>Invoice</b>, or <b>Receipt</b> once it’s paid: the PDF by email, or a text with a link to see it and pay. <b>Completion Report</b>, and <b>Progress Report</b> while tasks are still open. {{reports}}', 'portal-tile', 'oak'],
        ['What you can send', '<b>Completion Report</b>, and <b>Progress Report</b> while tasks are still open. Once the office has sent the Customer Portal, it shows here too, so you can send the link again. {{reports}}', 'share-crew', 'c'],
        ['Send it', 'Pick <b>Email</b>, <b>Text</b> or <b>More</b>. Email and Text open your phone’s Mail or Messages with everything filled in, and you tap Send there. {{fix-send}}', ''],
        ['The Customer Portal', 'Under the tiles you can see if the customer opened their link and when. Reports have a <b>Save to Customer Portal</b> button so they show there too.', 'rep-buttons', 'oak'],
        ['Turn it off or replace a link', 'On the share page, <b>Turn Off Portal Link</b> closes that one page. <b>Replace Link</b> makes a new one if the old link went to the wrong person.', '', 'oak'],
        ['Emergency switch', 'Settings, <b>Customer Portal</b>. Turning it off closes every customer page at once. It also shows how many links are open and if anyone is guessing at links.', 'portal-setting', 'o']
      ],
      see: ['reports', 'pay']
    },
    plan: {
      t: 'Maintenance Program and Referrals', s: 'Yearly visits at a member rate, and a thank-you for referrals', who: 'oak',
      intro: 'A customer enrolled in the Maintenance Program gets a scheduled visit once or twice a year at a member rate. Nothing is collected up front. The visit is a normal job, and the invoice goes out after the work with the discount already on it. A customer who sends you a new customer earns a discount on one maintenance visit.',
      steps: [
        ['Enroll a customer', 'Open the customer and scroll to <b>Maintenance Program</b>. Tap <b>Enroll in Maintenance Program</b>.', 'plan-enroll'],
        ['How often, when and the rate', 'Choose <b>Once a Year</b> or <b>Twice a Year</b>, pick the month of the next visit, and set the member rate. Tap <b>Enroll</b>. The record now shows <b>Member</b> and the month of the next visit.', 'plan-form'],
        ['The visit goes on the job list a month ahead', 'A month before the visit month, the visit shows up on the job list as a <b>New Request</b> with the Plumbing Maintenance Visit checklist, and a task shows up with your other tasks: schedule their maintenance visit. It comes with a ready text asking what day works.', 'plan-task'],
        ['Schedule the visit', 'Tap <b>Schedule Visit</b> on the task or on the customer’s record, pick the date and time, and tap Schedule. The visit moves to Scheduled and the task checks itself off. If the visit was deleted, Schedule Visit starts a new one with the checklist filled in.', 'plan-visit', 'oa'],
        ['Invoice after the work', 'When the visit is done, invoice it like any job. The invoice already has the <b>Maintenance Program Discount</b> on it. The enrollment then moves on to the next visit, six months or a year out. {{bill}}', 'plan-invoice'],
        ['Who referred them', 'When you add or edit a customer, fill in <b>Referred By</b> with the customer who sent them. It has to be someone already in Customers.', 'plan-refby'],
        ['The thank-you', 'Once the new customer pays an invoice, the one who sent them earns a thank-you: a discount on one maintenance visit. A task appears with a ready thank-you text. Their record shows it under <b>Referrals</b>, and it goes on their next program visit’s invoice by itself, in place of the member rate.', 'plan-ref'],
        ['See every member', 'Tap <b>Directory</b>, <b>Customers</b>, then <b>Maintenance Program</b>. Members are listed with the soonest visit first, followed by any thank-yous waiting to be used.', 'plan-list'],
        ['Set the rates', 'In <b>Settings</b>, tap <b>Maintenance Program and Referrals</b> to set the member rate for new members, the referral thank-you, and which service a program visit uses. Change the visit’s checklist or price under Directory, Services.', 'plan-settings', 'o']
      ],
      tips: ['The customer sees “Maintenance Program member” and the month of their next visit on their Customer Portal page. The rate and referrals never show there.', ['Did the visit as part of another job? Open that job, tap Edit, and tick Maintenance Program Visit so it counts.', 'oa'], 'On any invoice for a member, the Discount box has a Use Member Rate button. A waiting thank-you has a Use Referral Thank-You button.', 'To take someone out, open the customer, tap Edit Enrollment, then End Enrollment. Past visits and invoices stay as they are.', ['Keep the program billed after each visit. Charging a fee for the program itself, or promising free repairs, can fall under Florida’s service warranty rules (Chapter 634), so check with your accountant or insurance agent first.', 'o']],
      see: ['cust', 'job', 'bill', 'portal']
    },
    bill: {
      t: 'Estimates and Invoices', s: 'Start either way, convert, options and terms', who: 'oak',
      intro: 'You can start with an estimate and convert it to an invoice once the customer says yes, or skip the estimate and go straight to an invoice. Both are tied to a job.',
      steps: [
        ['Start from the job', 'Open the job. Under <b>Estimate and Invoice</b>, the estimate is on the left and the invoice on the right, each with its status on top, like Not sent, Sent, Converted, Unpaid or Paid. Tap <b>+ Estimate</b>, or <b>+ Invoice</b> to skip straight to billing. Either one starts with the job’s service price, or its One-Time price, already filled in.', 'bill-start'],
        ['Or from the Invoices list', 'Tap <b>Work</b>, then <b>Invoices</b>, then <b>New Estimate/Invoice</b>, and pick the job.', 'bill-from-work'],
        ['Labor', 'Pick the job. Hours fill in from the job’s tasks and the rate comes from Settings. Change either one for this estimate.', 'bill-labor'],
        ['Materials', '<b>Copy from Job</b> brings in the job’s materials with your prices. Add more from the Price Book. Change the quantity or price on any line.', 'bill-mats'],
        ['Options for the customer', 'Give good, better, best choices with <b>Add Option</b>. The customer picks one and it goes on the invoice.', 'bill-options'],
        ['How materials show', 'At the bottom of the Materials Needed card, <b>Separate Line Items</b> lists every part and <b>Single Line Item</b> shows one Materials total. Below that are Other Charges, a Discount, Notes and the Totals.', 'bill-detail'],
        ['Payment terms', 'On an invoice, pick <b>On Receipt</b>, <b>Net 15</b> or <b>Net 30</b>. New invoices start at Net 15. The due date sets itself from the invoice date.', 'bill-terms'],
        ['The estimate or invoice page', 'It opens on <b>Details</b>: the job, the status, the dates and the totals, with <b>Edit</b> at the top right. The <b>Customer</b> card under it has Call, Text and Email, and <b>Share with Customer</b>.', 'bill-edit'],
        ['Send the estimate', 'Tap <b>Share with Customer</b>, then <b>Estimate</b> for the PDF, or <b>Customer Portal</b> for the live link. {{portal}}', 'bill-share-est'],
        ['Approve and convert', 'When the customer says yes, open the estimate, tap <b>Approved</b>, then <b>Convert to Invoice</b>.', 'bill-approve'],
        ['Complete and Invoice', 'No estimate? When the work is done, tap <b>Complete and Invoice</b> at the bottom of the job. It marks the job complete and makes the invoice from the job’s labor and materials.', 'bill-complete', 'oa'],
        ['No estimate?', 'When the job shows Completed, open it and tap <b>+ Invoice</b> under Estimate and Invoice. It fills in from the job’s labor and materials.', 'bill-start', 'k'],
        ['See what they see', 'Near the bottom of an invoice, <b>Preview What the Customer Sees</b> shows the PDF. <b>Void Invoice</b> cancels it and keeps it on record.', 'bill-preview']
      ],
      tips: [['Labor rate, tax, numbering, terms text and the estimate valid days are in Settings, Invoices and Estimates.', 'o'], 'Extra work on the same job? Use New Estimate or New Invoice at the bottom of the Estimate and Invoice box.'],
      see: ['pay', 'portal']
    },
    pay: {
      t: 'Get Paid', s: 'Ways to Pay, payments, reminders', who: 'oak',
      intro: 'Every unpaid invoice shows the customer how to pay. You record payments as they come in, and card payments through Square record themselves.',
      steps: [
        ['Set up Ways to Pay once', 'Settings, <b>Ways to Pay</b>. Turn on card through Square, check, cash, Cash App, Venmo and Zelle, and fill in your handles. These print on every unpaid invoice.', 'pay-ways', 'o'],
        ['Send the invoice', 'On the invoice, tap <b>Share with Customer</b>, then <b>Invoice</b>. Email sends the PDF. Text sends a short note with a link where the customer sees the invoice and the ways to pay. {{portal}}', 'pay-share'],
        ['Record a part payment', 'Under <b>Payments</b>, enter the amount, how they paid, the date and a note like a check number. Tap <b>Record Part Payment</b>. The balance updates, and the invoice shows as Partly paid with what is left.', 'pay-part'],
        ['Paid in full', 'When the rest comes in, tap <b>Paid in Full</b>. The invoice turns Paid and the paid receipt is ready to send.', 'pay-full'],
        ['Quick mark paid from the job', 'On the job, under the invoice, pick how they paid, like By Check, and tap <b>Mark Paid</b>.', 'pay-job'],
        ['Past due reminder', 'Past due invoices show a yellow banner at the top. <b>Send Reminder</b> opens a text to the customer with the balance and a link.', 'pay-remind'],
        ['See the money', 'Work, Invoices, under the search box: <b>Income</b> shows money received by week, month and year, and <b>QuickBooks Export</b> gets it out for your books. {{exports}}', 'pay-income']
      ],
      tips: ['If a customer taps I Sent My Payment on their portal, you get a notice on the Customer card. Check your account, then mark it paid.', 'Home shows Money Owed, with past due invoices first.'],
      see: ['bill', 'portal', 'exports']
    },
    books: {
      t: 'Monthly Books', s: 'Import the bank statement and get the monthly report', who: 'oak',
      intro: 'Once a month, bring in the bank statement. The app sorts every charge into a category, matches every deposit to its invoice payment, and gives you one report with money in, money out and profit.',
      steps: [
        ['Download from the bank', 'Sign in to the bank, open the business account, and choose Download Account Activity. Pick last month’s dates and the Comma Delimited (CSV) format.', ''],
        ['Import it', 'Work, Invoices, <b>Books</b>, then <b>Import Bank Statement</b>, and pick the file. Lines you imported before are skipped, so overlapping dates are fine.', 'books-import'],
        ['Check the charges', 'Each charge has a category picked for you when the app knows the store. Pick one for the rest. Transfers, card payments, tax payments and owner draws go under Not an expense.', 'books-charges'],
        ['Check the deposits', 'Under Money In, each deposit shows the invoice payment it matches. If a payment was never recorded, pick the invoice and the app records it for you. Pick Other income, Refund or Transfer for the rest.', 'books-deposits'],
        ['Save and read the report', 'Tap <b>Save and Close</b>. The <b>Monthly Report</b> opens: money in with labor and materials apart, money out by category, profit, and any recorded payment the bank hasn’t shown yet.', 'books-report'],
        ['Print it', '<b>Print or Save PDF</b> makes a one-page report for the month to print and staple to the statement.', 'books-print'],
        ['Send the accountant the books', 'Under <b>For Your Accountant</b>, pick the period, like Last Quarter. <b>Send to Accountant</b> makes one Excel file and opens your share menu. Pick Mail and paste the accountant’s address, which the app copies for you. On a computer the file downloads and an email opens for you to attach it.', 'books-send']
      ],
      tips: ['The app remembers your choice for each store, so the second month goes faster.', 'You get a task each month to import the statement, and one two weeks before each estimated tax date to send the books.', 'Cash purchases never reach the bank. Add those with New Expense and pick Cash.'],
      see: ['exports', 'pay']
    },
    svc: {
      t: 'Services', s: 'What they do and how to make a new one', who: 'oak', ro: 'k',
      intro: 'A service is a job you do often, like a water heater install. It holds the typical price, time, the task list and the materials. Picking it on a new job fills all of that in.',
      steps: [
        ['Find your services', 'Tap <b>Directory</b>, then <b>Services</b>. Each shows its price, typical time and materials cost. Tap one to change it.', 'svc-list'],
        ['Make a new one', 'Tap <b>New Service</b>. Give it a name, the typical price and hours, and what’s included. What’s Included prints on estimates.', 'svc-form'],
        ['Tasks and materials', 'Add each work step with how hard it is and the minutes it takes. Then add the materials it uses with quantities. These copy onto every job that uses the service.', 'svc-tasks'],
        ['Use it on a job', 'Pick it in the Service box on New Job, or add it to a job that’s already made with <b>Add Another Service</b>. {{job}}', 'job-form-svc']
      ],
      see: ['job', 'pb']
    },
    pb: {
      t: 'Price Book and Materials', s: 'Set your own prices and categories', who: 'oak', ro: 'ak',
      intro: 'The Price Book is the list of parts and materials with their prices. Those prices fill in when you add an item to a job, estimate, invoice or service.',
      steps: [
        ['Open the Price Book', 'Tap <b>Directory</b>, then <b>Inventory</b>, then <b>Price Book</b>.', 'pb-open'],
        ['Browse or search', 'The search box is at the top with <b>New Item</b> under it. Search by name, like sanitary tee, or scroll the items grouped by category. The back arrow returns to Inventory.', 'pb-list'],
        ['Set your price', 'Tap an item to see each size. Type your price for any size. Leave it blank to keep the standard price shown.', 'pb-item'],
        ['Categories and types', 'Tap <b>Categories</b> on Inventory, next to Price Book. It looks the same: search at the top, like valves, and <b>New Category</b> to add one. Tap a category to rename it, add types, or hide it. Changes show for everyone.', 'pb-cats', 'o']
      ],
      see: ['stock', 'svc']
    },
    stock: {
      t: 'Inventory and Restocking', s: 'What’s on the truck, running low, the cart', ro: 'k',
      intro: 'Inventory is what you have on the truck and in the shop. The app counts it down as materials are used on jobs and tells you when to restock.',
      steps: [
        ['Counts', 'Directory, Inventory. The top shows how many items, their value and how many are running low. Use <b>−</b> and <b>+</b> to change a count.', 'inv-count'],
        ['Full, Low or Out', 'Small stuff like fittings, glue and tape just uses <b>Full</b>, <b>Low</b> or <b>Out</b>. Tap the one that fits.', 'inv-flo'],
        ['Add an item', 'Tap <b>New Item</b>. Pick the kind, how to track it, then the category, type and item from the Price Book. Add the bin or shelf and when to alert you.', 'inv-new'],
        ['Restock List', 'Tap <b>Restock List</b> on Inventory to see everything at or under its alert level. <b>Download PDF</b> makes a checklist sorted by bin for the supply house.', 'inv-restock'],
        ['Shopping cart', 'The cart at the top right lists what jobs need that you don’t have. Check items off as you buy them. <b>Bought</b> shows what you got, and <b>Stores</b> keeps supply houses for sending orders. The cart fills the screen; the arrow at the top left takes you back.', 'inv-cart']
      ],
      tips: ['Mark materials Used on a job and they come out of inventory by themselves.'],
      see: ['pb']
    },
    team: {
      t: 'Add a Team Member', s: 'Add, set pay, send the invite', who: 'o',
      intro: 'Add each person once with their contact details, access and pay. Then send them an invite link so they can make their own sign-in.',
      steps: [
        ['Open Team and Time Cards', 'Tap the gear for <b>Settings</b>, then <b>Team and Time Cards</b>.', 'team-open'],
        ['Your team', 'Everyone is listed with their access, pay and any missing paperwork.', 'team-list'],
        ['New Team Member', 'Scroll down and tap <b>New Team Member</b>.', 'team-add'],
        ['Name, phone and email', 'The name is required, plus a phone or an email so you can send the invite. Add their address for your records.', 'team-form'],
        ['Access', 'Pick <b>Crew</b>, <b>Admin</b> or <b>Clerk</b>. The line underneath explains what they can see. {{roles}}', 'team-access'],
        ['Pay', 'Pick the employment type and enter their <b>Hourly Rate</b>. Payroll totals use this. Only you see it.', 'team-pay'],
        ['Hiring paperwork', 'Enter the hire date and check off the W-4 and I-9 for employees, or the W-9 for contractors. Keep the signed forms somewhere safe. Never type a Social Security number into the app.', 'team-papers'],
        ['Save, then send the invite', 'Tap <b>Save and Close</b>. Their record opens with <b>Text Invite</b> and <b>Email Invite</b>. When they make an account with the link, it links to their record and pay.', 'team-invite']
      ],
      tips: ['To take someone’s access away, open them, tap Edit, then Remove User at the bottom. Their hours are kept.', 'Preview Login Page shows what they see when they open the invite.'],
      see: ['roles', 'time']
    },
    roles: {
      t: 'Roles and Permissions', s: 'What Owner, Admin, Clerk and Crew can do',
      intro: 'There is one Owner. Everyone else is Admin, Clerk or Crew. The owner sets this under Access when adding or editing a team member. {{team}}',
      table: {
        head: ['', 'Owner', 'Admin', 'Clerk', 'Crew'],
        rows: [
          ['Jobs and Calendar', 'Yes', 'Yes', 'View', 'Yes'],
          ['Job checklists', 'Yes', 'Yes', 'View', 'Yes'],
          ['To-do tasks', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['Customers', 'Yes', 'Yes', 'Yes', 'No'],
          ['Estimates, invoices, payments', 'Yes', 'Yes', 'Yes', 'No'],
          ['Services', 'Yes', 'Yes', 'View', 'No'],
          ['Inventory and the cart', 'Yes', 'Yes', 'View', 'Yes'],
          ['Price Book prices', 'Yes', 'View', 'View', 'No'],
          ['Books, reports and exports', 'Yes', 'Yes', 'Yes', 'No'],
          ['Time cards', 'All', 'All', 'All', 'Their own'],
          ['Help Center', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['Settings, pay rates, the team', 'Yes', 'No', 'No', 'No']
        ]
      },
      steps: [
        ['Owner', 'Sees and changes everything, including Settings, pay rates and the team.', ''],
        ['Admin', 'Office and paperwork: sees everything, including invoices, customers, books and everyone’s time cards, but not Settings. Can use a time card.', ''],
        ['Clerk', 'Office help: invoices, estimates, payments, customers, reports and exports. Can see jobs, services and inventory but not change them. No Settings.', ''],
        ['Crew', 'Their own time card, jobs, job checklists, to-dos and inventory. No invoices, customer list, services, books or settings, and they can’t delete a job. When they finish a job, the invoice goes out from the office.', 'team-access']
      ],
      tips: ['Everyone has this Help Center. Each person only sees the guides and steps for what their access can use.'],
      see: ['team']
    },
    time: {
      t: 'Time Cards and Payroll', s: 'Clock in, pay periods, payroll files',
      intro: 'The crew clock in and out on their phones. The app adds up hours, takes out breaks, works out overtime and gives you payroll totals each pay period.',
      alt: { c: { t: 'Your Time Card', s: 'Clock in and out, breaks and your hours', intro: 'Clock in when you start and out when you finish, right from Home. The app adds up your hours and takes out breaks.' } },
      steps: [
        ['Clock in and out', 'Each person clocks in from Home. You can see who is on the clock under <b>Team Time Cards</b>, and clock someone in for them.', 'time-home', 'oak'],
        ['Clock in and out', 'Your <b>Time Card</b> is on Home. Tap <b>Clock In</b> when you start and <b>Clock Out</b> when you finish. <b>Start Break</b> and <b>End Break</b> keep breaks off your hours.', 'time-crew', 'c'],
        ['Your hours', 'The card shows your hours today, this week and this month. <b>See My Time Card</b> lists every shift. If a time is wrong, ask Mike to fix it.', '', 'c'],
        ['Open the time cards', 'Tap <b>View All</b> on Home, or Settings, Team and Time Cards, then <b>Time Cards</b>.', 'team-add', 'o'],
        ['Open the time cards', 'Tap <b>View All</b> next to Team Time Cards on Home.', 'time-home', 'ak'],
        ['This pay period', 'Hours, overtime and gross pay for each person, with the run date and pay date at the top. Over 40 hours in a Wednesday-to-Tuesday week is time and a half.', 'time-sheet', 'oak'],
        ['Download for payroll', 'Under <b>Downloads</b>, get the last or this pay period as a file with one line per person, or every shift for any dates.', 'time-dl', 'oak'],
        ['Payday', 'In Team and Time Cards, set the <b>Next Payroll Day</b>. You and the Clerk get a reminder at 7 AM that day.', 'time-payday', 'o']
      ],
      tips: [['To fix a shift, open the person’s time card and tap Edit on that day.', 'oak']],
      see: ['team', 'exports']
    },
    settings: {
      t: 'Settings, Button by Button', s: 'What each row in Settings does',
      intro: 'Tap the gear at the top right to open Settings. It is grouped under headings: Your Settings, Business, Data, and Help and About. Only the owner sees Business and Data.',
      steps: [
        ['Your Settings', '<b>Account</b>: your name, phone and password. <b>Appearance</b>: Simple or Detailed view and light or dark. <b>Backup</b>: download this month’s backup. <b>Notifications</b>: turn alerts on for this phone.', 'set-top', 'oak'],
        ['Your Settings', '<b>Account</b>: your name, phone and password. <b>Appearance</b>: Simple or Detailed view and light or dark. <b>Notifications</b>: turn alerts on for this phone.', '', 'c'],
        ['Business', '<b>Business Info</b>: name, phone, email, license and review link. <b>Invoices and Estimates</b>: labor rate, tax, numbers, terms and layout. <b>One-Tap PDF</b>: send PDFs in one tap on iPhone. <b>Ways to Pay</b>: how customers pay. <b>Maintenance Program and Referrals</b>: the member rate, the referral thank-you and the visit service. <b>Customer Portal</b>: the on and off switch. <b>Team and Time Cards</b>: people, pay and payday.', 'set-biz', 'o'],
        ['Data, Help and About', '<b>Data</b>: backup, restore and clear. <b>Data Usage</b>: how much is stored and how long it’s kept. <b>Help Center</b>: these guides. <b>About the App</b>: the version, <b>Update App</b>, saving status, what changed recently and how to add the app to your Home Screen.', 'set-help', 'o'],
        ['Help and About', '<b>Help Center</b>: these guides. <b>About the App</b>: the version, <b>Update App</b>, saving status, what changed recently and how to add the app to your Home Screen.', '', 'akc']
      ],
      see: ['exports', 'team', 'plan']
    },
    exports: {
      t: 'Reports and Exports', s: 'Backups, QuickBooks, payroll and more', list: true, who: 'oak',
      intro: 'Pick what you want to get out of the app. Each one shows where the button is and what the file has in it.',
      kids: ['x-backup', 'x-qb', 'x-cust', 'x-inv', 'x-pays', 'x-income', 'x-payroll', 'x-time', 'x-jobs', 'x-excel']
    },
    'x-backup': {
      t: 'Backup Everything', s: 'One file with all your data, once a month', who: 'oak',
      intro: 'A backup is one file with every job, invoice, customer and stock item. Download one each month and keep them all. Home reminds you when it’s time.',
      steps: [
        ['Download it', 'Settings, <b>Backup</b>, then <b>Download Backup</b>. The file is named with the date, like 2026-12-10_RPM Data Export.json.', 'data-backup'],
        ['Save it to iCloud', 'One time: in the Files app make a folder in iCloud Drive called RP Management Backups. Each month, save the backup there when iPhone asks.', ''],
        ['Restore one', 'Settings, <b>Data</b>, then <b>Restore a Backup</b>, and pick the file. It asks for your password first.', 'data-restore', 'o']
      ],
      tips: ['Photos aren’t in the backup. Completion report PDFs keep them.'],
      see: ['x-jobs']
    },
    'x-qb': {
      t: 'QuickBooks Export', s: 'Customers and invoices to import into QuickBooks', who: 'oak',
      intro: 'Two files that QuickBooks can import: customers first, then invoices.',
      steps: [
        ['Open it', 'Work, Invoices, <b>QuickBooks Export</b>. Pick the dates. The totals show what was invoiced, collected and still owed.', 'data-qb'],
        ['Download in order', 'Tap <b>1. Customers (CSV)</b>, then <b>2. Invoices (CSV)</b>, and import them into QuickBooks in that order. How to Import, Step by Step walks you through it.', 'data-qb-files'],
        ['No repeats', 'Downloading the invoice file marks those invoices as sent, so next month’s file won’t repeat them. Uncheck <b>Only Invoices Not Sent to QuickBooks Yet</b> to get them again.', '']
      ],
      see: ['x-pays', 'x-excel']
    },
    'x-cust': {
      t: 'Customer List', s: 'Every customer with contact details', who: 'oak',
      intro: 'Your customer list comes out as a spreadsheet file with names, phones, emails, addresses and customer numbers.',
      steps: [
        ['Download it', 'Work, Invoices, <b>QuickBooks Export</b>, then <b>1. Customers (CSV)</b>. Set the dates to All Time to get everyone.', 'data-qb-files']
      ],
      tips: ['CSV files open in Excel, Numbers or Google Sheets.', 'Customers are also a tab in Everything in Excel.'],
      see: ['x-excel']
    },
    'x-inv': {
      t: 'Invoice List', s: 'Every invoice with totals and balance', who: 'oak',
      intro: 'Two ways to get invoices out, depending on what you need.',
      steps: [
        ['For checking totals', 'QuickBooks Export, <b>Invoice Totals (CSV)</b>: one line per invoice with number, customer, labor, materials, tax, total, paid and balance.', 'data-qb-more'],
        ['For QuickBooks', '<b>2. Invoices (CSV)</b> has every line of every invoice, laid out for QuickBooks to import. {{x-qb}}', 'data-qb-files']
      ],
      see: ['x-qb']
    },
    'x-pays': {
      t: 'Payments Received', s: 'Every payment with date, method and amount', who: 'oak',
      intro: 'A list of every payment in the dates you pick: date, invoice, customer, how they paid, note and amount.',
      steps: [
        ['Download it', 'Work, Invoices, QuickBooks Export, pick the dates, then <b>Payments Received (CSV)</b>.', 'data-qb-more']
      ],
      see: ['x-income']
    },
    'x-income': {
      t: 'Income Report', s: 'Money in by week, month and year', who: 'oak',
      intro: 'A quick look at money received by the date it came in. Nothing to download, it’s right on screen.',
      steps: [
        ['Open it', 'Work, Invoices, <b>Income</b>.', 'pay-income'],
        ['Weekly, monthly, year to date', 'Switch at the top. Each row is one week or month with the number of payments and the total.', 'data-income']
      ],
      see: ['x-pays']
    },
    'x-payroll': {
      t: 'Payroll', s: 'Hours, overtime and gross pay per person', who: 'oak',
      intro: 'One line per person for a pay period: regular hours, overtime, rate and gross pay. Hand it to whoever runs payroll.',
      steps: [
        ['Download it', 'Open the time cards, then under <b>Downloads</b> tap <b>Last Pay Period (CSV)</b> or <b>This Pay Period (CSV)</b>. {{time}}', 'time-dl']
      ],
      see: ['x-time', 'time']
    },
    'x-time': {
      t: 'Time Entries', s: 'Every shift with clock in, clock out and breaks', who: 'oak',
      intro: 'Every shift for the dates you pick, with clock in, clock out, breaks and hours.',
      steps: [
        ['Download it', 'Open the time cards, then under Downloads pick the <b>Dates</b> and tap <b>Time Entries (CSV)</b>. {{time}}', 'time-dl']
      ],
      see: ['x-payroll']
    },
    'x-jobs': {
      t: 'Jobs', s: 'Every job is in the monthly backup', who: 'oak',
      intro: 'There isn’t a separate jobs spreadsheet. Every job is in the backup, and jobs stay in the app until you delete them.',
      steps: [
        ['Every job', 'The monthly backup has every job with its tasks, materials, notes and dates. {{x-backup}}', 'data-backup']
      ],
      see: ['x-backup']
    },
    'x-excel': {
      t: 'Everything in Excel', s: 'One workbook for your accountant', who: 'oak',
      intro: 'One Excel file with a tab for each: invoices, payments, payroll hours, customers, material receipts and sales tax by month.',
      steps: [
        ['Download it', 'Work, Invoices, QuickBooks Export, pick the dates, then <b>Everything in Excel</b>.', 'data-qb-more']
      ],
      tips: ['This is the easiest file to send your accountant at tax time. Pick Last Year for the dates.'],
      see: ['x-qb']
    },
    fix: {
      t: 'Troubleshooting', s: 'What to do when something isn’t working', list: true,
      intro: 'Pick what’s going wrong. Start with Quick Fixes: most problems go away after an update or reopening the app, and none of these steps lose anything that’s already saved.',
      kids: ['fix-first', 'fix-save', 'fix-old', 'fix-stuck', 'fix-button', 'fix-alerts', 'fix-send', 'fix-missing', 'fix-help']
    },
    'fix-first': {
      t: 'Quick Fixes to Try First', s: 'Four steps that fix most problems',
      intro: 'Try these in order. Check if the problem is gone after each one.',
      steps: [
        ['Check the dot', 'Look at the dot at the top, next to Search. <b>Green</b>: everything is saved online. <b>Yellow</b>: still saving, give it a few seconds. <b>Red with Offline</b>: no signal. Keep working; changes wait on the phone and save once service is back.', 'fix-dot'],
        ['Pull down to update', 'On any page, pull the screen down until the note at the top says <b>Release to update</b>, then let go. The RP logo shows with <b>Updating…</b> while the app gets the newest version and fresh data.', ''],
        ['Close and reopen', 'Swipe up from the bottom of the screen and pause, then swipe the app up and away. Open it again from the Home Screen.', ''],
        ['Update App', 'Settings, <b>About the App</b>, then <b>Update App</b>. The page shows the version, the date it came out and what changed recently.', 'fix-ver']
      ],
      tips: ['Still stuck? Turn the phone off and on, then open the app again.'],
      see: ['fix-help']
    },
    'fix-save': {
      t: 'Something Didn’t Save', s: 'A change is missing or went back',
      intro: 'Every change saves online by itself, and other phones see it within a few seconds. When that can’t happen, the app says so.',
      steps: [
        ['Look at the dot', 'Yellow or red means the change is still on this phone, and it saves by itself once there’s signal. Don’t delete the app from the Home Screen while the dot is red, or those changes are lost. {{fix-first}}', 'fix-dot'],
        ['Not saving online', 'A yellow box on Home that says <b>Not saving online</b> means changes stay on this phone only. Tap <b>Try Again</b>. If it comes back, take a screenshot of it, since it shows the reason.', ''],
        ['Check the saving status', 'Settings, <b>About the App</b> says <b>Saving online: yes</b>, or NO with the reason.', 'fix-about'],
        ['Forms need Save', 'New Job, Edit Customer, invoices and other forms save when you tap <b>Save</b> or <b>Save and Close</b>. Closing with the X first leaves them as they were.', ''],
        ['Another phone looks behind', 'Pull down on that phone to bring it up to date.', '']
      ],
      see: ['fix-first', 'fix-help']
    },
    'fix-old': {
      t: 'The App Looks Old', s: 'A new button or change isn’t showing',
      intro: 'Phones keep a copy of the app so it opens fast with no signal. Sometimes that copy is a version behind.',
      steps: [
        ['Update it', 'Pull down on any page and let go, or go to Settings, <b>About the App</b>, and tap <b>Update App</b>. The version and the date it came out are at the top of that page.', 'fix-ver'],
        ['Still old?', 'Close the app all the way and open it again. {{fix-first}}', '']
      ],
      see: ['fix-first']
    },
    'fix-stuck': {
      t: 'The App Is Frozen or Blank', s: 'Won’t scroll, won’t open, or shows a white screen',
      intro: 'Your jobs, invoices and customers are stored online, not just on the phone, so these steps are safe.',
      steps: [
        ['Close and reopen', 'Swipe the app away and open it again. {{fix-first}}', ''],
        ['Check the internet', 'Open Safari and load any website. The app works with no signal once it’s open, but signing in needs it.', ''],
        ['Restart the phone', 'Turn the phone off and on, then open the app.', ''],
        ['Sign in again', 'If it asks, sign in with the same email and password. Everything comes back as it was.', ''],
        ['Last resort: add it again', 'Only when the dot was green last time: delete the app icon from the Home Screen, open <b>app.rowlandplumbing.com</b> in Safari, sign in, then tap Share and <b>Add to Home Screen</b>. Turn Notifications back on afterward.', '']
      ],
      see: ['fix-help']
    },
    'fix-button': {
      t: 'A Button Does Nothing', s: 'Tapping doesn’t open or change anything',
      intro: 'Most buttons that can’t do something say why in a short message at the top of the screen.',
      steps: [
        ['Read the message at the top', 'It explains things like a missing phone number, or that your account can’t make that change.', ''],
        ['Close any box first', 'A box in the middle of the screen, like one asking to confirm, has to be answered first. Tap Cancel or the X.', ''],
        ['View only', 'If the dot says <b>View only</b>, or a message says view-only access, the account can look but not change things. The owner can change that in Settings, <b>Team</b>. {{roles}}', ''],
        ['Then the quick fixes', 'Pull down to update, or close and reopen the app. {{fix-first}}', '']
      ],
      see: ['fix-first']
    },
    'fix-alerts': {
      t: 'No Notifications or Badge Number', s: 'Phone alerts or the number on the app icon don’t show',
      intro: 'Alerts and the number on the icon need to be turned on once on each phone.',
      steps: [
        ['Turn them on in the app', 'Settings, <b>Notifications</b>, then <b>Turn On</b>. Once on, <b>Send a Test</b> checks it works.', ''],
        ['Allow them on the iPhone', 'iPhone Settings, Notifications, <b>RP Manager</b> (or <b>RP Management</b> on a phone that added the app before it was renamed). Turn on Allow Notifications and Badges. If the app’s Notifications page says <b>Blocked</b>, this is the fix.', 'fix-push'],
        ['Use the Home Screen app', 'Alerts only work in the app opened from the Home Screen, not in Safari.', ''],
        ['What the number means', 'The number on the icon counts your unfinished tasks, plus new website requests for the owner and Admin. No number means nothing is waiting.', '']
      ],
      see: ['fix-first']
    },
    'fix-send': {
      t: 'A PDF, Text or Email Won’t Send', s: 'Sharing an invoice, estimate or report',
      intro: 'Sharing opens your phone’s own Messages or Mail with everything filled in. You tap Send there.',
      steps: [
        ['Check the customer', 'Text needs a phone number and Email needs an email address on the customer. Open the customer and tap <b>Edit</b> to add them.', '', 'oak'],
        ['Check the customer', 'Text needs a phone number and Email needs an email address on the customer. Ask the office to add them.', '', 'c'],
        ['Try More', 'On the share page, <b>More</b> opens the iPhone share menu, where you can pick Mail, Messages or Save to Files.', ''],
        ['PDF not attached', 'If Messages or Mail opens without the PDF, set up <b>One-Tap PDF</b> in Settings.', '', 'o']
      ],
      see: ['portal', 'reports']
    },
    'fix-missing': {
      t: 'Something Is Missing', s: 'A job, invoice or customer isn’t where you expect',
      intro: 'Usually it’s just hidden by a filter.',
      alt: { c: { s: 'A job or item isn’t where you expect' } },
      steps: [
        ['Check the filter', 'Lists open on a filter, like Requests or Unpaid. Tap <b>All</b> to see everything.', ''],
        ['Search for it', 'Tap the magnifying glass at the top and type a name, street or number. {{nav}}', ''],
        ['Just deleted it?', 'Tap <b>Undo</b> in the message at the top. It only stays a few seconds.', ''],
        ['Restore a backup', 'Settings, <b>Data</b>, <b>Restore a Backup</b> brings back everything in that file, but it replaces what’s in the app now. Talk to Solomon before using it. {{x-backup}}', '', 'o']
      ],
      see: ['fix-help']
    },
    'fix-help': {
      t: 'Still Not Working', s: 'How to get help fast',
      intro: 'A screenshot and a few words make it quick to fix.',
      steps: [
        ['Take a screenshot', 'Press the side button and volume up together. Get the whole screen, including the dot at the top.', ''],
        ['Say what happened', 'What you tapped, what you expected, and what happened instead.', ''],
        ['Send it to Solomon', 'Text the screenshot and the note. Settings, <b>About the App</b> has the version number to include.', 'fix-about']
      ],
      see: ['fix-first']
    }
  }
};
