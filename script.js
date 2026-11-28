const openTextButton = document.getElementById("open-text-button");
const textField = document.getElementById("text-field");

class Segment {
    constructor(text, isHighlight, isParagraph) {
        this.text = text;
        this.isHighlight = isHighlight;
        this.image = "";
        this.color = this.generateColor();
        this.rgb = `rgb(${this.color.r}, ${this.color.g}, ${this.color.b})`;
        this.isParagraph = isParagraph;
    }

    loadFromLocalStorage(data) {
        this.text = data.text;
        this.isHighlight = data.isHighlight;
        this.image = data.image;
        this.rgb = data.rgb;
        this.isParagraph = data.isParagraph;
    }

    getLocalStore() {
        return {
            "text": this.text,
            "isHighlight": this.isHighlight,
            "image": this.image,
            "rgb": this.rgb,
            "isParagraph": this.isParagraph,
        }
    }

    generateColor() {
        const h = Math.random();
        const s = 0.16;
        const v = 0.89;

        return this.HSVtoRGB(h, s, v);
    }

    HSVtoRGB(h, s, v) {
        var r, g, b, i, f, p, q, t;
        if (arguments.length === 1) {
            s = h.s, v = h.v, h = h.h;
        }
        i = Math.floor(h * 6);
        f = h * 6 - i;
        p = v * (1 - s);
        q = v * (1 - f * s);
        t = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: r = v, g = t, b = p; break;
            case 1: r = q, g = v, b = p; break;
            case 2: r = p, g = v, b = t; break;
            case 3: r = p, g = q, b = v; break;
            case 4: r = t, g = p, b = v; break;
            case 5: r = v, g = p, b = q; break;
        }
        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }
}

class Text {
    constructor() {
        this.text = [];
        this.originalText = "";
    }

    loadFromSegments(segments) {
        this.text = segments;
    }

    loadText(text) {
        let splitted = text.split("\n");
        for (let i = 0; i < splitted.length; i++) {
            const segment = new Segment(splitted[i] + "\n", false, true);
            this.text.push(segment);
        }
    }

    printText() {
        console.log(this.text);
    }

    splitText(startIndex, length, segmentIndex) {
        let indexToBeReplaced = segmentIndex;
        let newSegment = [];

        const segment = this.text[segmentIndex];
        const segmentText = segment.text;
        for (let j = 0; j < segmentText.length; j++) {
            if (j == startIndex) {
                const firstThird = segmentText.slice(0, startIndex);
                const secondThird = segmentText.slice(startIndex, startIndex + length);
                const thirdThird = segmentText.slice(startIndex + length);

                const firstSegment = new Segment(firstThird, false, false);
                const secondSegment = new Segment(secondThird, true, false);
                const thirdSegment = new Segment(thirdThird, false, false);

                newSegment = [];

                for (let i = 0; i < 3; i++) {
                    if ([firstThird, secondThird, thirdThird][i]) {
                        newSegment.push([firstSegment, secondSegment, thirdSegment][i])
                    }
                }

                break;
            }
        }

        let newText = [];
        for (let i = 0; i < this.text.length; i++) {
            if (i == indexToBeReplaced) {
                for (let a = 0; a < newSegment.length; a++) {
                    newText.push(newSegment[a]);
                }
            } else {
                newText.push(this.text[i])
            }
        }

        this.text = newText;
    }

    updateView() {
        textField.innerHTML = "";
        for (let i = 0; i < this.text.length; i++) {
            const segment = this.text[i];
            if (segment.text == "") {
                continue;
            }
            const el = document.createElement("span");
            el.innerHTML = segment.text;
            if (segment.isHighlight) {
                el.classList.add("highlight");
                el.style.backgroundColor = segment.rgb;
            }
            if (segment.isParagraph) {
                el.style.display = "block";
                el.style.marginTop = "1rem";
            }
            el.onclick = function() {activeElement = this; showImage(segment)}
            textField.appendChild(el);
        }
    }
}

const textobj = new Text();
openTextButton.onchange = function(event) {
    const file = openTextButton.files[0];

    const reader = new FileReader();
    reader.readAsText(file, 'UTF-8');
    reader.onload = function({ target }) {
        //openTextButton.remove();

        textobj.text = [];

        textobj.loadText(target.result.replaceAll("\r\n", "\n"));
        textobj.updateView();
    }
}

function createAnnotationViewer(segment) {
    const annotationWindow = document.createElement("div");
    annotationWindow.className = "annotation-window";
    annotationWindow.style.backgroundColor = segment.rgb;

    const closeButton = document.createElement("button");
    closeButton.className = "close-button";
    closeButton.innerText = "x";
    closeButton.onclick = function() {annotationWindow.remove()};
    annotationWindow.appendChild(closeButton);

    const image = document.createElement("img");
    image.src = segment.image;
    annotationWindow.appendChild(image);

    document.getElementById("image-field").appendChild(annotationWindow);
}

function showImage(segment) {
    if (!segment.isHighlight) {
        return;
    }

    if (!segment.image) {
        const el = document.createElement("input");
        el.type = "file";
        el.onchange = function(event) {addImage(event, segment)};
        document.getElementById("image-field").appendChild(el);
    } else {
        createAnnotationViewer(segment);
    }
}

function addImage(event, segment) {
    var files = event.target.files;
    var reader = new FileReader();

    reader.onload = function(frEvent) {
        segment.image = frEvent.target.result;
        createAnnotationViewer(segment);
        updateLocalStorage();
    }
    reader.readAsDataURL(files[0]);

    event.target.remove();
}

let activeElement;

function addAnnotation() {
    const childIndex = Array.from(activeElement.parentNode.children).indexOf(activeElement);
    const selection = window.getSelection();
    const anchorOffset = selection.anchorOffset;
    const focusOffset = selection.focusOffset;
    const startIndex = Math.min(anchorOffset, focusOffset);
    const length = Math.max(anchorOffset, focusOffset) - startIndex;

    if (length == 0) {
        return;
    }

    textobj.splitText(startIndex, length, childIndex);
    textobj.updateView();

    updateLocalStorage();
}

function updateLocalStorage() {
    let textLocalStore = [];
    for (let i = 0; i < textobj.text.length; i++) {
        textLocalStore.push(JSON.stringify(textobj.text[i].getLocalStore()));
    }
    localStorage.setItem("text", JSON.stringify(textLocalStore));
}

getLocalStorage();

function getLocalStorage() {
    let segments = [];
    let segmentsData = JSON.parse(localStorage.getItem("text"));
    if (segmentsData == null) {
        return;
    }
    for (let i = 0; i < segmentsData.length; i++) {
        let segmentData = JSON.parse(segmentsData[i]);
        let segment = new Segment();
        segment.loadFromLocalStorage(segmentData);
        segments.push(segment);
    }
    textobj.loadFromSegments(segments);
    textobj.updateView();
}