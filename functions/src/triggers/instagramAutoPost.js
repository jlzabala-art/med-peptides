const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { getFirestore } = require("firebase-admin/firestore");
const instagramService = require("../services/instagram.service");

exports.instagramAutoPost = onDocumentWritten("blogPosts/{docId}", async (event) => {
  const afterData = event.data.after ? event.data.after.data() : null;
  const beforeData = event.data.before ? event.data.before.data() : null;

  if (!afterData) return null;

  const justPublished =
    afterData.publishToInstagram === true &&
    (!beforeData || beforeData.publishToInstagram !== true);

  if (justPublished && !afterData.instagramShared) {
    console.log("Triggering Instagram auto-post for blog:", afterData.title);

    const db = getFirestore();
    const igDoc = await db.collection("settings").doc("instagram").get();
    if (!igDoc.exists) {
      console.warn("No Instagram settings found (settings/instagram).");
      return null;
    }

    const igSettings = igDoc.data() || {};
    if (!instagramService.hasValidInstagramToken(igSettings)) {
      console.warn("Incomplete or expired Instagram credentials.");
      return null;
    }

    try {
      const result = await instagramService.publishPost(
        igSettings.accessToken,
        igSettings.igUserId,
        afterData.title,
        afterData.excerpt || afterData.summary || "",
        {
          instagramCaption: afterData.instagramCaption || "",
          hashtags: afterData.tags || [],
          imageUrl: afterData.instagramImageUrl || afterData.heroImageUrl || afterData.imageUrl || afterData.image || "",
        }
      );

      await event.data.after.ref.update({
        instagramShared: true,
        instagramMediaId: String(result.mediaId),
        instagramImageUrl: result.imageUrl,
        instagramSharedAt: new Date(),
        instagramPublishStatus: "published",
        instagramError: null,
      });

      console.log("Successfully auto-posted to Instagram:", result.mediaId);
    } catch (error) {
      console.error("Failed to auto-post to Instagram:", error.message);
      await event.data.after.ref.update({
        instagramPublishStatus: "failed",
        instagramError: error.message || "Instagram auto-post error",
      });
    }
  }

  return null;
});
