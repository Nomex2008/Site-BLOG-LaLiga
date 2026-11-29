import Mustache from "./mustache.js";
import processOpnFrmData from "./addOpinion.js";

const ARTICLES_PER_PAGE = 20;
const SERVER_URL = "https://wt.kpi.fei.tuke.sk/api";

export default [
    {
        hash: "welcome",
        target: "router-view",
        getTemplate: (targetElm) => {
            document.getElementById(targetElm).innerHTML =
                document.getElementById("template-welcome").innerHTML;
        }
    },
    {
        hash: "articles",
        target: "router-view",
        getTemplate: fetchAndDisplayArticles
    },
    {
        hash: "opinions",
        target: "router-view",
        getTemplate: createHtml4opinions
    },
    {
        hash: "addOpinion",
        target: "router-view",
        getTemplate: (targetElm) => {
            document.getElementById(targetElm).innerHTML =
                document.getElementById("template-addOpinion").innerHTML;

            document.getElementById("opnFrm").onsubmit = processOpnFrmData;
        }
    }
];

function createHtml4opinions(targetElm) {
    let opinions = [];

    try {
        opinions = JSON.parse(localStorage.getItem("laLigaOpinions")) || [];
    } catch (error) {
        opinions = [];
    }

    opinions = opinions.map((opinion) => ({
        ...opinion,
        createdDate: new Date(opinion.created).toLocaleString(),
        willReturnMessage: opinion.willReturn
            ? "I will return to this page."
            : "I will not return to this page."
    }));

    document.getElementById(targetElm).innerHTML = Mustache.render(
        document.getElementById("template-opinions").innerHTML,
        opinions
    );
}

function fetchAndDisplayArticles(targetElm, offsetFromHash) {
    const offset = Math.max(0, Number(offsetFromHash) || 0);
    const url = `${SERVER_URL}/article?max=${ARTICLES_PER_PAGE}&offset=${offset}`;

    const xhr = new XMLHttpRequest();

    xhr.addEventListener("load", function () {
        if (this.status === 200) {
            try {
                const data = JSON.parse(this.responseText);
                const totalCount = data.meta.totalCount;

                const viewData = {
                    articles: data.articles,
                    previousPage: offset > 0,
                    previousOffset: Math.max(0, offset - ARTICLES_PER_PAGE),
                    nextPage: offset + ARTICLES_PER_PAGE < totalCount,
                    nextOffset: offset + ARTICLES_PER_PAGE
                };

                document.getElementById(targetElm).innerHTML = Mustache.render(
                    document.getElementById("template-articles").innerHTML,
                    viewData
                );
            } catch (error) {
                showArticlesError(targetElm, error.message);
            }
        } else {
            showArticlesError(targetElm, `Server answered with ${this.status}: ${this.statusText}`);
        }
    });

    xhr.addEventListener("error", () => showArticlesError(targetElm, "Network error"));

    xhr.open("GET", url, true);
    xhr.send();
}

function showArticlesError(targetElm, errMessage) {
    document.getElementById(targetElm).innerHTML = Mustache.render(
        document.getElementById("template-articles-error").innerHTML,
        { errMessage }
    );
}