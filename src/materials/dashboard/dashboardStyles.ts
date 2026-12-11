// The stylesheet of every component in src/materials/dashboard, in the order the browser reads them. The dashboard's
// layout imports it once (and Storybook's preview does), after the global styles (design-system/globalStyles.ts), which
// hold the design system and the components the dashboard shares with the site.

// The order: a component after the components it uses, so its own rules win over theirs. A new dashboard component
// adds its stylesheet here, after what it uses.
import '@/materials/dashboard/Amount/Amount.scss';
import '@/materials/dashboard/AnswerBars/AnswerBars.scss';
import '@/materials/dashboard/Category/Category.scss';
import '@/materials/dashboard/CopyLink/CopyLink.scss';
import '@/materials/dashboard/Hint/Hint.scss';
import '@/materials/dashboard/CostDrawer/CostDrawer.scss';
import '@/materials/dashboard/CountBar/CountBar.scss';
import '@/materials/dashboard/DashboardHeader/DashboardHeader.scss';
import '@/materials/dashboard/DashboardPage/DashboardPage.scss';
import '@/materials/dashboard/DashboardMenu/DashboardMenu.scss';
import '@/materials/dashboard/DashboardSearch/DashboardSearch.scss';
import '@/materials/dashboard/DataTable/DataTable.scss';
import '@/materials/dashboard/EventList/EventList.scss';
import '@/materials/dashboard/MessageList/MessageList.scss';
import '@/materials/dashboard/MoneyList/MoneyList.scss';
import '@/materials/dashboard/SegmentedControl/SegmentedControl.scss';
import '@/materials/dashboard/FilterBar/FilterBar.scss';
import '@/materials/dashboard/NotificationList/NotificationList.scss';
import '@/materials/dashboard/NumberTile/NumberTile.scss';
import '@/materials/dashboard/PersonChip/PersonChip.scss';
import '@/materials/dashboard/PrintHead/PrintHead.scss';
import '@/materials/dashboard/PrintSheet/PrintSheet.scss';
import '@/materials/dashboard/Quote/Quote.scss';
import '@/materials/dashboard/Roster/Roster.scss';
import '@/materials/dashboard/SendSurveyDialog/SendSurveyDialog.scss';
import '@/materials/dashboard/Timeline/Timeline.scss';
import '@/materials/dashboard/WarnStatus/WarnStatus.scss';
import '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard.scss';
import '@/materials/dashboard/access/SaveAccessDialog/SaveAccessDialog.scss';
import '@/materials/dashboard/access/RolesPage/RolesPage.scss';
import '@/materials/dashboard/access/InternalRolesPage/InternalRolesPage.scss';
import '@/materials/dashboard/messages/MessageConversation/MessageConversation.scss';
import '@/materials/dashboard/messages/MessageInbox/MessageInbox.scss';
import '@/materials/dashboard/apps/AppCard/AppCard.scss';
import '@/materials/dashboard/notifications/NotificationsPanel/NotificationsPanel.scss';
import '@/materials/dashboard/money/ClaimReceipt/ClaimReceipt.scss';
import '@/materials/dashboard/money/ClaimPanel/ClaimPanel.scss';
import '@/materials/dashboard/money/ClaimsPrint/ClaimsPrint.scss';
import '@/materials/dashboard/money/CostsOfYear/CostsOfYear.scss';
import '@/materials/dashboard/money/IncomeDialog/IncomeDialog.scss';
import '@/materials/dashboard/money/YearOverview/YearOverview.scss';
import '@/materials/dashboard/money/ClaimsPage/ClaimsPage.scss';
import '@/materials/dashboard/money/ClaimPage/ClaimPage.scss';
import '@/materials/dashboard/money/IncomesPage/IncomesPage.scss';
import '@/materials/dashboard/me/StandingHistory/StandingHistory.scss';
import '@/materials/dashboard/me/BannerField/BannerField.scss';
import '@/materials/dashboard/me/DeleteAccount/DeleteAccount.scss';
import '@/materials/dashboard/me/ReceiptCamera/ReceiptCamera.scss';
import '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.scss';
import '@/materials/dashboard/me/OwnDetailsPage/OwnDetailsPage.scss';
import '@/materials/dashboard/me/OwnClaimsPage/OwnClaimsPage.scss';
import '@/materials/dashboard/me/OwnClaimPage/OwnClaimPage.scss';
import '@/materials/dashboard/me/NewClaimPage/NewClaimPage.scss';
import '@/materials/dashboard/members/MemberLinkDialog/MemberLinkDialog.scss';
import '@/materials/dashboard/members/MemberHistory/MemberHistory.scss';
import '@/materials/dashboard/members/MemberOverviewTab/MemberOverviewTab.scss';
import '@/materials/dashboard/members/MemberNotesTab/MemberNotesTab.scss';
import '@/materials/dashboard/members/MemberLinksTab/MemberLinksTab.scss';
import '@/materials/dashboard/members/MemberList/MemberList.scss';
import '@/materials/dashboard/members/TicketPage/TicketPage.scss';
