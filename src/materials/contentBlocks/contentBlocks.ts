// Every content block a page can hold, by the name the database stores ("block" in page_versions.blocks). The site, the
// page editor's preview and the page editor all read this one list: a block that is not here is never drawn and never
// offered in "Blok toevoegen".

import type { ComponentType } from 'react';

import { loadAllPosts, loadPastEventCards, loadPostGrid } from '@/modules/content/data/postBlocks';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';
import type { BlockLoader } from '@/modules/content/lib/pageVersion';
import { loadEvent, loadEventGrid, loadEventList, loadEventTimeline, loadWeeklyEventTabs } from '@/modules/events/data/eventBlocks';
import { loadTeam } from '@/modules/members/data/team';
import { loadSupporters } from '@/modules/money/data/supporters';

import CardGrid from './CardGrid/CardGrid';
import { cardGridEditor } from './CardGrid/CardGrid.editor';
import CollageHeader from './CollageHeader/CollageHeader';
import { collageHeaderEditor } from './CollageHeader/CollageHeader.editor';
import ContactForm from './ContactForm/ContactForm';
import { contactFormEditor } from './ContactForm/ContactForm.editor';
import DonationPicker from './DonationPicker/DonationPicker';
import { donationPickerEditor } from './DonationPicker/DonationPicker.editor';
import DownloadRows from './DownloadRows/DownloadRows';
import { downloadRowsEditor } from './DownloadRows/DownloadRows.editor';
import EventDetail from './EventDetail/EventDetail';
import { eventDetailEditor } from './EventDetail/EventDetail.editor';
import EventGrid from './EventGrid/EventGrid';
import { eventGridEditor } from './EventGrid/EventGrid.editor';
import EventListBlock from './EventListBlock/EventListBlock';
import { eventListBlockEditor } from './EventListBlock/EventListBlock.editor';
import EventTimeline from './EventTimeline/EventTimeline';
import { eventTimelineEditor } from './EventTimeline/EventTimeline.editor';
import FaqList from './FaqList/FaqList';
import { faqListEditor } from './FaqList/FaqList.editor';
import Gallery from './Gallery/Gallery';
import { galleryEditor } from './Gallery/Gallery.editor';
import GroupedCards from './GroupedCards/GroupedCards';
import { groupedCardsEditor } from './GroupedCards/GroupedCards.editor';
import Hero from './Hero/Hero';
import { heroEditor } from './Hero/Hero.editor';
import MediaGrid from './MediaGrid/MediaGrid';
import { mediaGridEditor } from './MediaGrid/MediaGrid.editor';
import MediaText from './MediaText/MediaText';
import { mediaTextEditor } from './MediaText/MediaText.editor';
import MemberCardFan from './MemberCardFan/MemberCardFan';
import { memberCardFanEditor } from './MemberCardFan/MemberCardFan.editor';
import NumberedList from './NumberedList/NumberedList';
import { numberedListEditor } from './NumberedList/NumberedList.editor';
import PageHeader from './PageHeader/PageHeader';
import { pageHeaderEditor } from './PageHeader/PageHeader.editor';
import PhotoCardGrid from './PhotoCardGrid/PhotoCardGrid';
import { photoCardGridEditor } from './PhotoCardGrid/PhotoCardGrid.editor';
import PhotoMosaic from './PhotoMosaic/PhotoMosaic';
import { photoMosaicEditor } from './PhotoMosaic/PhotoMosaic.editor';
import PhotoTimeline from './PhotoTimeline/PhotoTimeline';
import { photoTimelineEditor } from './PhotoTimeline/PhotoTimeline.editor';
import PictureSteps from './PictureSteps/PictureSteps';
import { pictureStepsEditor } from './PictureSteps/PictureSteps.editor';
import PostGrid from './PostGrid/PostGrid';
import { postGridEditor } from './PostGrid/PostGrid.editor';
import PostOverview from './PostOverview/PostOverview';
import { postOverviewEditor } from './PostOverview/PostOverview.editor';
import QuestionChat from './QuestionChat/QuestionChat';
import { questionChatEditor } from './QuestionChat/QuestionChat.editor';
import QuoteSwiper from './QuoteSwiper/QuoteSwiper';
import { quoteSwiperEditor } from './QuoteSwiper/QuoteSwiper.editor';
import SlidingRows from './SlidingRows/SlidingRows';
import { slidingRowsEditor } from './SlidingRows/SlidingRows.editor';
import StatusTable from './StatusTable/StatusTable';
import { statusTableEditor } from './StatusTable/StatusTable.editor';
import SupporterList from './SupporterList/SupporterList';
import { supporterListEditor } from './SupporterList/SupporterList.editor';
import TeamCollageHeader from './TeamCollageHeader/TeamCollageHeader';
import { teamCollageHeaderEditor } from './TeamCollageHeader/TeamCollageHeader.editor';
import TeamList from './TeamList/TeamList';
import { teamListEditor } from './TeamList/TeamList.editor';
import TextWithContents from './TextWithContents/TextWithContents';
import { textWithContentsEditor } from './TextWithContents/TextWithContents.editor';
import WeeklyEventTabs from './WeeklyEventTabs/WeeklyEventTabs';
import { weeklyEventTabsEditor } from './WeeklyEventTabs/WeeklyEventTabs.editor';

// One kind of content block.
export type ContentBlock = {
	// The block itself, drawn with the stored props.
	component: ComponentType<never>;
	// What the page editor shows for it (see <Name>.editor.ts).
	editor: BlockEditor;
	// Only for a block that shows data from Supabase (events, posts, the team): reads it once per page.
	load?: BlockLoader;
};

// The blocks by name, in the order of "Blok toevoegen" within each group.
export const CONTENT_BLOCKS: Record<string, ContentBlock> = {
	CardGrid: {
		component: CardGrid,
		editor: cardGridEditor,
	},
	CollageHeader: {
		component: CollageHeader,
		editor: collageHeaderEditor,
	},
	ContactForm: {
		component: ContactForm,
		editor: contactFormEditor,
	},
	DonationPicker: {
		component: DonationPicker,
		editor: donationPickerEditor,
	},
	DownloadRows: {
		component: DownloadRows,
		editor: downloadRowsEditor,
	},
	EventDetail: {
		component: EventDetail,
		editor: eventDetailEditor,
		load: loadEvent,
	},
	EventGrid: {
		component: EventGrid,
		editor: eventGridEditor,
		load: loadEventGrid,
	},
	EventListBlock: {
		component: EventListBlock,
		editor: eventListBlockEditor,
		load: loadEventList,
	},
	EventTimeline: {
		component: EventTimeline,
		editor: eventTimelineEditor,
		load: loadEventTimeline,
	},
	FaqList: {
		component: FaqList,
		editor: faqListEditor,
	},
	Gallery: {
		component: Gallery,
		editor: galleryEditor,
	},
	GroupedCards: {
		component: GroupedCards,
		editor: groupedCardsEditor,
	},
	Hero: {
		component: Hero,
		editor: heroEditor,
	},
	MediaGrid: {
		component: MediaGrid,
		editor: mediaGridEditor,
	},
	MediaText: {
		component: MediaText,
		editor: mediaTextEditor,
	},
	MemberCardFan: {
		component: MemberCardFan,
		editor: memberCardFanEditor,
	},
	NumberedList: {
		component: NumberedList,
		editor: numberedListEditor,
	},
	PageHeader: {
		component: PageHeader,
		editor: pageHeaderEditor,
	},
	PhotoCardGrid: {
		component: PhotoCardGrid,
		editor: photoCardGridEditor,
		load: loadPastEventCards,
	},
	PhotoMosaic: {
		component: PhotoMosaic,
		editor: photoMosaicEditor,
	},
	PhotoTimeline: {
		component: PhotoTimeline,
		editor: photoTimelineEditor,
	},
	PictureSteps: {
		component: PictureSteps,
		editor: pictureStepsEditor,
	},
	PostGrid: {
		component: PostGrid,
		editor: postGridEditor,
		load: loadPostGrid,
	},
	PostOverview: {
		component: PostOverview,
		editor: postOverviewEditor,
		load: loadAllPosts,
	},
	QuestionChat: {
		component: QuestionChat,
		editor: questionChatEditor,
	},
	QuoteSwiper: {
		component: QuoteSwiper,
		editor: quoteSwiperEditor,
	},
	SlidingRows: {
		component: SlidingRows,
		editor: slidingRowsEditor,
	},
	StatusTable: {
		component: StatusTable,
		editor: statusTableEditor,
	},
	SupporterList: {
		component: SupporterList,
		editor: supporterListEditor,
		load: loadSupporters,
	},
	TeamCollageHeader: {
		component: TeamCollageHeader,
		editor: teamCollageHeaderEditor,
		load: loadTeam,
	},
	TeamList: {
		component: TeamList,
		editor: teamListEditor,
		load: loadTeam,
	},
	TextWithContents: {
		component: TextWithContents,
		editor: textWithContentsEditor,
	},
	WeeklyEventTabs: {
		component: WeeklyEventTabs,
		editor: weeklyEventTabsEditor,
		load: loadWeeklyEventTabs,
	},
};
