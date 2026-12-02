const BLOG_TAG = "la-liga-project-2026";

export default class ArticleFormsHandler {
    constructor(articlesServerUrl) {
        this.serverUrl = articlesServerUrl;
    }

    assignFormAndArticle(
        formElementId,
        cssClass2hideElement,
        articleId,
        offset,
        totalCount
    ) {
        this.cssCl2hideElm = cssClass2hideElement;

        const artForm = document.getElementById(formElementId);

        if (!artForm) {
            console.error(`Form with id "${formElementId}" was not found.`);
            return;
        }

        this.formElements = artForm.elements;

        // Upload controls are optional.
        const showUploadButton = this.formElements.namedItem("btShowFileUpload");
        const uploadButton = this.formElements.namedItem("btFileUpload");
        const cancelUploadButton = this.formElements.namedItem("btCancelFileUpload");

        if (showUploadButton) {
            showUploadButton.onclick = () => this.showFileUpload();
        }
        if (uploadButton) {
            uploadButton.onclick = () => this.uploadImg();
        }
        if (cancelUploadButton) {
            cancelUploadButton.onclick = () => this.cancelFileUpload();
        }

        if (Number(articleId) >= 0) {
            // Edit an existing article (author stays as it was).
            this.articleId = articleId;
            this.offset = offset;
            this.totalCount = totalCount;

            artForm.onsubmit = (event) => this.processArtEditFrmData(event);
        } else {
            // Insert a new article: prefill author from Google sign-in.
            const authorField = this.formElements.namedItem("author");

            if (authorField && !authorField.value && window.currentGoogleUser?.name) {
                authorField.value = window.currentGoogleUser.name;
            }

            artForm.onsubmit = (event) => this.processArtInsertFrmData(event);
        }
    }

    showFileUpload() {
        const fieldset = this.formElements.namedItem("fsetFileUpload");
        const button = this.formElements.namedItem("btShowFileUpload");

        if (fieldset) fieldset.classList.remove(this.cssCl2hideElm);
        if (button) button.classList.add(this.cssCl2hideElm);
    }

    cancelFileUpload() {
        const fieldset = this.formElements.namedItem("fsetFileUpload");
        const button = this.formElements.namedItem("btShowFileUpload");

        if (fieldset) fieldset.classList.add(this.cssCl2hideElm);
        if (button) button.classList.remove(this.cssCl2hideElm);
    }

    /* -------------------- AJAX helper (XMLHttpRequest) -------------------- */

    sendRequest(method, url, body, onSuccess, onError, isJson = true) {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);

        if (isJson) {
            xhr.setRequestHeader("Content-Type", "application/json;charset=utf-8");
        }

        xhr.onload = () => {
            let responseData = {};

            try {
                responseData = xhr.responseText ? JSON.parse(xhr.responseText) : {};
            } catch (error) {
                responseData = {};
            }

            if (xhr.status >= 200 && xhr.status < 300) {
                onSuccess(responseData);
            } else {
                onError(
                    responseData.error ||
                    responseData.message ||
                    `Server answered with ${xhr.status}: ${xhr.statusText}`
                );
            }
        };

        xhr.onerror = () => onError("Network error.");

        xhr.send(isJson ? JSON.stringify(body) : body);
    }

    uploadImg() {
        const fileInput = this.formElements.namedItem("flElm");

        if (!fileInput || !fileInput.files.length) {
            window.alert("Please, choose an image file.");
            return;
        }

        const imgLinkElement = this.formElements.namedItem("imageLink");

        if (!imgLinkElement) {
            window.alert("The imageLink field was not found.");
            return;
        }

        const imgData = new FormData();
        imgData.append("file", fileInput.files[0]);

        this.sendRequest(
            "POST",
            `${this.serverUrl}/fileUpload`,
            imgData,
            (responseJSON) => {
                if (!responseJSON.fullFileUrl) {
                    window.alert("Image uploading failed: the server did not return fullFileUrl.");
                    return;
                }

                imgLinkElement.value = responseJSON.fullFileUrl;
                this.cancelFileUpload();
                window.alert("Image uploaded successfully.");
            },
            (message) => window.alert(`Image uploading failed: ${message}`),
            false // FormData: browser sets Content-Type itself
        );
    }

    getArticleData() {
        const getValue = (fieldName) => {
            const field = this.formElements.namedItem(fieldName);
            return field ? field.value.trim() : "";
        };

        const title = getValue("title");
        const author = getValue("author") || "anonymous";
        const imageLink = getValue("imageLink");
        const content = getValue("content");

        if (!title) {
            window.alert("Please enter an article title.");
            return null;
        }

        if (!content) {
            window.alert("Please enter article content.");
            return null;
        }

        // Keywords entered by the user + the hidden blog tag (always added).
        const userTags = getValue("tags")
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag && tag !== BLOG_TAG);

        const tags = [BLOG_TAG, ...userTags];

        const articleData = { title, author, content, tags, tag: BLOG_TAG };

        if (imageLink) {
            articleData.imageLink = imageLink;
        }

        return articleData;
    }

    processArtEditFrmData(event) {
        event.preventDefault();

        const articleData = this.getArticleData();
        if (!articleData) return;

        this.sendRequest(
            "PUT",
            `${this.serverUrl}/article/${encodeURIComponent(this.articleId)}`,
            articleData,
            () => {
                window.alert("Article updated successfully.");
                window.location.hash =
                    `#article/${this.articleId}/${this.offset}/${this.totalCount}/0`;
            },
            (message) => window.alert(`Failed to update article: ${message}`)
        );
    }

    processArtInsertFrmData(event) {
        event.preventDefault();

        const articleData = this.getArticleData();
        if (!articleData) return;

        this.sendRequest(
            "POST",
            `${this.serverUrl}/article`,
            articleData,
            (createdArticle) => {
                window.alert("Article added successfully.");
                window.location.hash = createdArticle.id !== undefined
                    ? `#article/${createdArticle.id}/0/0/0`
                    : "#articles";
            },
            (message) => window.alert(`Failed to add article: ${message}`)
        );
    }
}