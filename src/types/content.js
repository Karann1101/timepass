/**
 * @typedef {'pdf'|'ppt'|'video'|'audio'} FileType
 * @typedef {'en'|'hi'|'mr'|'ta'|'te'|'kn'|'bn'|'or'} ContentLanguage
 * @typedef {'field_work'|'theory'|'safety'} ContentTag
 * @typedef {'Draft'|'Released'|'Expired'} ContentStatus
 */

/**
 * @typedef {Object} ContentItem
 * @property {number} id
 * @property {string} title
 * @property {string|null} description
 * @property {FileType} file_type
 * @property {number} file_size_mb
 * @property {string|null} thumbnail_url
 * @property {ContentLanguage} language
 * @property {ContentTag} content_tag
 * @property {number} topic_id
 * @property {number} company_id
 * @property {number} uploaded_by
 * @property {ContentStatus} status
 * @property {string|null} signed_url
 */

/**
 * @typedef {Object} ContentListResponse
 * @property {ContentItem[]} items
 * @property {number} total
 * @property {number} page
 * @property {number} page_size
 */

/**
 * @typedef {ContentItem & { access_logs?: object[], expires_at?: string }} ContentDetail
 */

export {}
