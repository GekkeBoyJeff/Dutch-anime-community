// The global styles: every stylesheet that every page shares, in the order the browser reads them. First the design
// system (the colour palette, then the reset and the type classes), then the stylesheet of every component in
// src/materials except the dashboard's own, which the dashboard's layout adds (dashboardStyles.ts),
// and of the cards of a module that the site shows too, such as MemberCard.
// The root layout imports this once, and so does Storybook's preview. One list makes one fixed cascade: when two rules
// are equally specific, the later one wins, and here that is decided by this list instead of by how the bundler happens
// to split files.

// The order of the components: the tiers from small to large, and within a tier a component after the components it
// uses, so its own rules win over theirs. A new component adds its stylesheet here, in its tier, after what it uses.

// The design system.
import '@/design-system/theme.scss';
import '@/design-system/base.scss';

// Basics: the smallest pieces.
import '@/materials/basics/Icon/Icon.scss';
import '@/materials/basics/Interactive/Interactive.scss';
import '@/materials/basics/Spinner/Spinner.scss';
import '@/materials/basics/Button/Button.scss';
import '@/materials/basics/Actions/Actions.scss';
import '@/materials/basics/Content/Content.scss';
import '@/materials/basics/Alert/Alert.scss';
import '@/materials/basics/Media/Media.scss';
import '@/materials/basics/Logo/Logo.scss';
import '@/materials/basics/Avatar/Avatar.scss';
import '@/materials/basics/Breadcrumb/Breadcrumb.scss';
import '@/materials/basics/Column/Column.scss';
import '@/materials/basics/Columns/Columns.scss';
import '@/materials/basics/Stack/Stack.scss';
import '@/materials/basics/Container/Container.scss';
import '@/materials/basics/DateLine/DateLine.scss';
import '@/materials/basics/DateTile/DateTile.scss';
import '@/materials/basics/Divider/Divider.scss';
import '@/materials/basics/GoldLines/GoldLines.scss';
import '@/materials/basics/IconMark/IconMark.scss';
import '@/materials/basics/LetterMark/LetterMark.scss';
import '@/materials/basics/Link/Link.scss';
import '@/materials/basics/Meta/Meta.scss';
import '@/materials/basics/MarkedText/MarkedText.scss';
import '@/materials/basics/Pill/Pill.scss';
import '@/materials/basics/Progress/Progress.scss';
import '@/materials/basics/StepBar/StepBar.scss';
import '@/materials/basics/Rating/Rating.scss';
import '@/materials/basics/Section/Section.scss';
import '@/materials/basics/Shortcut/Shortcut.scss';
import '@/materials/basics/Skeleton/Skeleton.scss';
import '@/materials/basics/StatusBarFill/StatusBarFill.scss';
import '@/materials/basics/Tag/Tag.scss';
import '@/materials/basics/CountUp/CountUp.scss';

// Forms: the fields.
import '@/materials/forms/Checkbox/Checkbox.scss';
import '@/materials/forms/TextInput/TextInput.scss';
import '@/materials/forms/Select/Select.scss';
import '@/materials/forms/SegmentedControl/SegmentedControl.scss';
import '@/materials/forms/Autocomplete/Autocomplete.scss';
import '@/materials/forms/Combobox/Combobox.scss';
import '@/materials/forms/CheckboxGroup/CheckboxGroup.scss';
import '@/materials/forms/Field/Field.scss';
import '@/materials/forms/FieldRow/FieldRow.scss';
import '@/materials/forms/FieldSet/FieldSet.scss';
import '@/materials/forms/FileUpload/FileUpload.scss';
import '@/materials/forms/Form/Form.scss';
import '@/materials/forms/NumberField/NumberField.scss';
import '@/materials/forms/DayPicker/DayPicker.scss';
import '@/materials/forms/RadioGroup/RadioGroup.scss';
import '@/materials/forms/Switch/Switch.scss';
import '@/materials/forms/TextArea/TextArea.scss';
import '@/materials/forms/TextToolbar/TextToolbar.scss';
import '@/materials/forms/RichTextField/RichTextField.scss';
import '@/materials/forms/FieldWithButton/FieldWithButton.scss';

// Components: pieces built from basics.
import '@/materials/components/Accordion/Accordion.scss';
import '@/modules/members/components/MemberCard/MemberCard.scss';
import '@/modules/money/components/AmountPicker/AmountPicker.scss';
import '@/materials/components/AnnouncementBar/AnnouncementBar.scss';
import '@/materials/components/AvatarStack/AvatarStack.scss';
import '@/materials/components/Card/Card.scss';
import '@/materials/components/Chip/Chip.scss';
import '@/modules/members/components/CardStage/CardStage.scss';
import '@/materials/components/SplashStage/SplashStage.scss';
import '@/modules/members/components/CardViewer/CardViewer.scss';
import '@/materials/components/ChatMessage/ChatMessage.scss';
import '@/modules/money/components/RewardTile/RewardPicture.scss';
import '@/modules/money/components/RewardTile/RewardTile.scss';
import '@/materials/contentBlocks/QuestionChat/Chat/Chat.scss';
import '@/materials/components/CookieConsent/CookieConsent.scss';
import '@/materials/contentBlocks/Hero/NextConCard/NextConCard.scss';
import '@/materials/components/PhotoPlaceholder/PhotoPlaceholder.scss';
import '@/modules/events/components/EventCard/EventCard.scss';
import '@/modules/events/components/EventRows/EventRows.scss';
import '@/materials/components/FactList/FactList.scss';
import '@/materials/components/IconFactList/IconFactList.scss';
import '@/modules/content/components/PostCard/PostCard.scss';
import '@/materials/components/Menu/Menu.scss';
import '@/materials/components/ListItem/ListItem.scss';
import '@/materials/components/TimelineItem/TimelineItem.scss';
import '@/materials/components/MenuFeatured/MenuFeatured.scss';
import '@/materials/components/MenuPanel/MenuPanel.scss';
import '@/materials/components/Modal/Modal.scss';
import '@/materials/components/Popover/Popover.scss';
import '@/materials/components/Note/Note.scss';
import '@/materials/components/Notification/Notification.scss';
import '@/materials/contentBlocks/PhotoCardGrid/PhotoCard/PhotoCard.scss';
import '@/materials/contentBlocks/QuoteSwiper/QuoteCard/QuoteCard.scss';
import '@/materials/components/SectionHead/SectionHead.scss';
import '@/materials/contentBlocks/SlidingRows/SlidingRow/SlidingRow.scss';
import '@/materials/components/Stamp/Stamp.scss';
import '@/materials/contentBlocks/PictureSteps/StepPicture/StepPicture.scss';
import '@/materials/components/Steps/Steps.scss';
import '@/materials/contentBlocks/PhotoMosaic/PhotoViewer/PhotoViewer.scss';
import '@/materials/components/VideoLightbox/VideoLightbox.scss';
import '@/materials/components/Swiper/Swiper.scss';
import '@/materials/components/Tabs/Tabs.scss';
import '@/materials/dashboard/DashboardMenu/UserChip/UserChip.scss';
import '@/materials/components/EmptyState/EmptyState.scss';
import '@/materials/components/InlineError/InlineError.scss';

// Content blocks: the blocks a page is built from.
import '@/materials/contentBlocks/CardGrid/CardGrid.scss';
import '@/materials/contentBlocks/CollageHeader/CollageHeader.scss';
import '@/materials/contentBlocks/ContactForm/ContactForm.scss';
import '@/materials/contentBlocks/DonationPicker/DonationPicker.scss';
import '@/materials/contentBlocks/DownloadRows/DownloadRows.scss';
import '@/materials/contentBlocks/EventDetail/EventDetail.scss';
import '@/materials/contentBlocks/EventGrid/EventGrid.scss';
import '@/materials/contentBlocks/EventListBlock/EventListBlock.scss';
import '@/materials/contentBlocks/EventTimeline/EventTimeline.scss';
import '@/materials/contentBlocks/FaqList/FaqList.scss';
import '@/materials/contentBlocks/Gallery/Gallery.scss';
import '@/materials/contentBlocks/GroupedCards/GroupedCards.scss';
import '@/materials/contentBlocks/Hero/Hero.scss';
import '@/materials/contentBlocks/MediaGrid/MediaGrid.scss';
import '@/materials/contentBlocks/MediaText/MediaText.scss';
import '@/materials/contentBlocks/MemberCardFan/MemberCardFan.scss';
import '@/materials/contentBlocks/NumberedList/NumberedList.scss';
import '@/materials/contentBlocks/PageHeader/PageHeader.scss';
import '@/materials/contentBlocks/PhotoCardGrid/PhotoCardGrid.scss';
import '@/materials/contentBlocks/PhotoMosaic/PhotoMosaic.scss';
import '@/materials/contentBlocks/PhotoTimeline/PhotoTimeline.scss';
import '@/materials/contentBlocks/PictureSteps/PictureSteps.scss';
import '@/materials/contentBlocks/PostGrid/PostGrid.scss';
import '@/materials/contentBlocks/PostOverview/PostOverview.scss';
import '@/materials/contentBlocks/QuestionChat/QuestionChat.scss';
import '@/materials/contentBlocks/QuoteSwiper/QuoteSwiper.scss';
import '@/materials/contentBlocks/SlidingRows/SlidingRows.scss';
import '@/materials/contentBlocks/StatusTable/StatusTable.scss';
import '@/materials/contentBlocks/SupporterList/SupporterList.scss';
import '@/materials/contentBlocks/TeamList/TeamList.scss';
import '@/materials/contentBlocks/TextWithContents/TextWithContents.scss';
import '@/materials/contentBlocks/WeeklyEventTabs/WeeklyEventTabs.scss';

// Structures: the frame of the site.
import '@/modules/content/components/Article/MoreNews.scss';
import '@/modules/content/components/Article/Article.scss';
import '@/materials/structures/Footer/Footer.scss';
import '@/materials/structures/Navigation/Navigation.scss';
import '@/materials/structures/SiteFrame/SiteFrame.scss';
