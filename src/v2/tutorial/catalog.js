/* LifeLedger v2 interactive help. Documentation only: never executes a mutation. */
const entry=(id,title,description,where,buttons,target,online=true)=>({id,title,description,where,buttons:buttons.map(([label,effect,caution=''])=>({label,effect,caution})),target,online});
const tab=name=>({route:'Tabs',tab:name});
const route=(name,params)=>({route:name,params});
const hoa=(section)=>route(section==='reports'?'Reports':section==='contacts'?'Contacts':'HOAService',section==='reports'||section==='contacts'?undefined:{section});
export const TUTORIAL_VERSION=2;
export const RESIDENT_MODULES=[
 entry('home','Home dashboard','Your overview shows HOA notices, dues, collection schedules, and personal balance.','Home tab',[
  ['Notifications','Opens HOA notifications. A red count means there are unread notices.','An approved HOA membership and internet access are needed.'],
  ['Pay Dues','Opens HOA charges and payment instructions.','A payment claim is not approved until HOA staff verify it.'],
  ['Report Tracking','Opens the resident report tracker.','This is not an emergency dispatch service.']],tab('Home')),
 entry('hoa','HOA services','Browse resident services by category or search for a module.','HOA tab',[
  ['Find an HOA service','Filters the visible service tiles by the words you enter.'],
  ['Service tile','Opens that HOA service if your property membership is approved.','HOA services require an online check.']],tab('HOA')),
 entry('announcements','Announcements','Read subdivision notices published by HOA officers.','HOA → Community',[
  ['Announcements','Opens notices for your authorized community.'],
  ['Refresh','Reloads the latest announcements when available.']],hoa('announcements')),
 entry('myproperty','My Property','View your approved property name, type, status, lot area and main photo.','HOA → Community',[[
  'Refresh Property','Reloads your authorized property record.'
 ]],hoa('myproperty')),
 entry('notifications','Notifications','See unread HOA updates and status changes.','HOA → Community',[
  ['Notifications','Opens your HOA inbox.'],
  ['Mark as read','Marks the selected message as read when the server confirms.']],hoa('notifications')),
 entry('garbage','Garbage collection','Check collection schedules and phase notifications.','HOA → Community',[
  ['Garbage collection','Shows your HOA collection schedule and notices.'],
  ['Refresh','Requests current collection data from the server.','Truck entry alone does not mean collection has started in your phase.']],hoa('garbage')),
 entry('elections','Election notices','Read election notices, eligible activities and candidate information.','HOA → Community',[
  ['Election notices','Opens the currently published HOA election information.'],
  ['Eligibility','Displays available eligibility information where enabled.','This informational preview never records a vote. Online Voting is a separate, independently authorized module.']],hoa('elections')),
 entry('onlinevoting','Online Voting','Check election eligibility, verify your second factor and submit one confidential ballot only when legally authorized and enabled.','HOA → Community',[
  ['View eligibility and ballot','Checks your own reviewed eligibility and the server-controlled voting window.'],
  ['Verify authenticator','Verifies a second-factor code; do not share the code with another person.'],
  ['Review and submit ballot','Shows your choices and requests final confirmation before submitting.','A successful official ballot cannot be changed or cast again.'],
  ['Check receipt','Checks the inclusion of the saved receipt code without showing selections.']],route('OnlineVoting')),
 entry('officers','HOA officers','See the published directory and history of HOA officials.','HOA → Community',[
  ['HOA officers','Opens the published HOA officer records.']],hoa('officers')),
 entry('bookings','Facility bookings','View amenities and request an available schedule.','HOA → Facilities',[
  ['Book Facility','Opens the booking form for an available HOA facility.'],
  ['Submit booking','Requests a reservation; the server checks availability.','Do not assume the booking is confirmed until the server accepts it.'],
  ['Cancel','Requests cancellation when your booking is eligible.']],hoa('bookings')),
 entry('requests','Service requests','Request HOA assistance and follow available updates.','HOA → Facilities',[
  ['New request','Opens a service request form.'],
  ['Submit','Sends the completed request to HOA staff for review.']],hoa('requests')),
 entry('reports','Report tracking','Submit problems and follow the staff resolution timeline.','HOA → Report tracking',[
  ['Send report','Creates a report with category, location, description and suggested urgency.','The HOA office sets final priority.'],
  ['Refresh reports','Reloads reports associated with your authorized property.'],
  ['View progress','Shows public progress updates and completion evidence for that report.'],
  ['View verified completion photo','Opens approved, authorized completion evidence.']],hoa('reports')),
 entry('documents','Documents','Request official HOA documents and track releases.','HOA → Facilities',[
  ['New request','Selects a document type and submits its requirements.'],
  ['Download','Opens an authorized issued PDF when available.','Document requests must be approved before release.']],hoa('documents')),
 entry('dues','HOA dues','See charges, deadlines and payment verification status.','HOA → Finance',[
  ['Pay Now','Shows official HOA payment instructions and reference details.','Never send money to an unverified account.'],
  ['Submit payment proof','Uploads a payment reference or receipt for staff verification.','Submitting a receipt is not payment approval.'],
  ['Refresh','Loads current charge/payment status.']],hoa('dues')),
 entry('receipts','Payment receipts','Review authorized records of confirmed HOA payments.','HOA → Finance',[
  ['Receipts','Opens released payment records.'],
  ['View receipt','Opens an authorized payment receipt when available.']],hoa('receipts')),
 entry('visitor','Visitor Pass','Create a visitor QR pass and manage its validity.','HOA → Operations',[
  ['Create visitor pass','Creates a time-limited visitor QR for an invited guest.','Do not share account credentials with visitors.'],
  ['Share QR','Shares the visitor token with your expected guest.','A guard must validate the QR against the server at entry.'],
  ['Revoke','Invalidates an unused visitor pass.']],hoa('visitor')),
 entry('delivery','Delivery & Gate Pass','Register authorized delivery or construction visits.','HOA → Operations',[
  ['Create pass','Starts the delivery/construction application.'],
  ['Submit','Sends the vehicle, materials and visit details for review.'],
  ['View QR','Shows a pass only after the required approval/payment steps.','A guard must still check eligibility at the gate.']],hoa('delivery')),
 entry('vehicles','Vehicle stickers','Request HOA verification and sticker issuance for resident vehicles.','HOA → Operations',[
  ['Add vehicle','Opens the vehicle registration form.'],
  ['Submit application','Sends vehicle information for HOA review.'],
  ['View sticker','Displays an issued sticker credential when available.','Issuance and revocation are managed by authorized HOA staff.']],hoa('vehicles')),
 entry('contacts','HOA contacts','Find verified HOA office, maintenance and emergency telephone numbers.','HOA → Operations',[
  ['Call','Opens the phone dialer for the listed number.','For immediate emergencies, call the appropriate emergency service directly.'],
  ['Refresh','Gets the latest published, permitted contact information.']],hoa('contacts')),
 entry('finance','Personal finance','Six private money tools. HOA dues and receipts are only in the HOA tab.','Finance tab',[
  ['Accounts & transactions','Opens your accounts and income/expense records.'],
  ['Spending insights','Opens your personal income and expense summaries.'],
  ['Open HOA services','Switches to the HOA tab for official dues and receipts.','HOA payments require a verified resident account and internet access.']],tab('Finance'),false),
 ...[
  ['Money','Accounts & transactions','Record balances, income and expenses.',[['Add account','Opens a form for a new account.'],['Add transaction','Records income or an expense for your selected account.'],['Save','Validates and stores your changes; errors should leave the form open.']]],
  ['Budget','Budgets','Set personal spending limits and review category use.',[['Add budget','Creates a personal spending target.'],['Save','Stores changes to a budget.']]],
  ['Savings','Savings goals','Monitor progress toward personal savings targets.',[['Add goal','Creates a savings goal.'],['Save','Stores the current goal changes.']]],
  ['Insights','Spending insights','Review income, expenses and personal budget trends.',[['Cash-flow chart','Shows recorded income and expenses across recent months.']]],
  ['Afford','Can I afford this?','Estimate a purchase using available money and a reserve you choose.',[['Enter price','Enter the purchase price.'],['Safety reserve','Keep money aside for essentials and HOA dues.','Estimates do not read HOA account balances.']]],
  ['LifeCost','Life cost','Estimate monthly living costs using recorded expenses.',[['Monthly estimate','Shows a monthly average from recent recorded personal expenses.','Incomplete records can understate actual costs.']]],
 ].map(([key,title,description,buttons])=>entry(`finance-${key.toLowerCase()}`,title,description,`Finance → ${title}`,buttons,route(key),false)),
 entry('profile','Profile & settings','Review your account and application preferences.','Profile tab',[
  ['Settings','Opens appearance and other app preferences.'],
  ['Help & tutorials','Opens the guide and interactive tutorials.'],
  ['Choose a different portal','Returns to portal selection, without granting another role.'],
  ['Sign out','Ends this authenticated session on this device.']],tab('Profile'),false),
];
export const GUARD_MODULES=[
 entry('scan','Visitor & truck scan','Validate QR credentials through the server before granting entry.','Scan tab',[
  ['Scan QR','Opens the camera scanner for a visitor, vehicle or truck credential.','Do not admit anyone based on a screenshot alone.'],
  ['Confirm entry','Records entry only after valid server verification.','An offline device cannot authorize entry.'],
  ['Start shift','Records the beginning of an authorized guard shift.']],tab('Scan')),
 entry('inside','People & vehicles inside','Review active gate entries and record their exits.','Inside tab',[
  ['Refresh','Loads the current register of active entries.'],
  ['Check out','Records departure against an open authorized visit.']],tab('Inside')),
 entry('passes','Delivery & gate passes','Verify construction and delivery vehicle passes.','Passes tab',[
  ['Search','Finds a pass by a permitted reference or vehicle number.'],
  ['Check in','Records authorized arrival after verification.'],
  ['Check out','Closes an existing gate visit.']],tab('Passes')),
 entry('incidents','Guard incidents','Report security incidents during your shift.','Incidents tab',[
  ['Report incident','Opens the incident report fields.'],
  ['Submit','Records the incident for HOA review.','In an immediate emergency follow the security emergency procedure.'],
  ['End shift','Closes your assigned shift with required handover notes.']],tab('Incidents')),
 entry('guard-profile','Profile & contacts','Access your account, duty contacts and role options.','Profile tab',[
  ['HOA contact directory','Opens the published contact list.'],
  ['Switch role','Changes between your explicitly assigned guard and maintenance roles, if authorized.'],
  ['Help & tutorials','Opens this interactive guide.'],
  ['Sign out','Ends the current session.']],tab('Profile'),false),
];
export const STAFF_MODULES=[
 entry('tasks','Assigned tasks','Read work orders assigned to your verified maintenance account.','Tasks tab',[
  ['Refresh tasks','Reloads your currently assigned work.'],
  ['Save progress / start task','Records progress notes and starts or updates a task.'],
  ['Upload verified after-photo','Submits photographic proof to the trusted verification pipeline.','The file must pass the server-side malware scan.'],
  ['Submit completion for approval','Requests HOA review of completed work.','Requires approved evidence; does not close the task automatically.']],tab('Tasks')),
 entry('staff-contacts','HOA contacts','Access the directory published for authorized field staff.','Contacts tab',[
  ['Call','Opens the device dialer for the selected permitted contact.'],
  ['Refresh','Reloads the contact directory.']],tab('Contacts')),
 entry('staff-profile','Profile & account','Check your account, role, privacy and preferences.','Profile tab',[
  ['Switch role','Opens the other field role only if admin assigned it to you.'],
  ['Help & tutorials','Replays these instructions.'],
  ['Sign out','Ends the current device session.']],tab('Profile'),false),
];
export const modulesForRole=role=>role==='maintenance'?STAFF_MODULES:role==='guard'?GUARD_MODULES:RESIDENT_MODULES;
export const quickTourIds=role=>role==='maintenance'?['tasks','staff-contacts','staff-profile']:role==='guard'?['scan','inside','passes','incidents','guard-profile']:['home','hoa','reports','visitor','dues','finance','profile'];
export const tutorialKey=(userId,role)=>`lifeledger:interactive-tutorial:v${TUTORIAL_VERSION}:${userId}:${role}`;
