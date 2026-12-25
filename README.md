# qrbook

Create a foldable ebook gift card for any store that provides a redemption link. The app runs in your browser. It doesn't upload your cover, open the redemption link, or send your message to a server.

## Build and open the app

Use Node.js 22.12 or later. In the project folder, run:

```sh
npm ci
npm run build
```

Open `dist/index.html` in your browser. This single file includes the app and fonts, so you can copy it to another device and use it offline.

For development, run `npm run dev`. Run `npm test` to check gift link handling and message wrapping.

## Make a card

1. Choose a JPG, PNG, or WebP cover, drag it onto **Book cover**, or copy the image and press **Ctrl+V** on the page. On a Mac, press **Command+V**. Pasting another image replaces the cover without cropping it.
2. In **Gift redemption link**, paste the link the recipient uses to claim the ebook, not the book's store page. Anyone with the PDF or a photo of the QR code can read the link.
3. Enter a personal message or leave it blank to write one by hand.
4. Choose **US Letter** or **A4**. In the **Inside** preview, compare the full link below the QR code with the redemption link from the store. Review **Outside**, then select **Download PDF**.

## Print and fold

1. Print both pages on one sheet of the selected size. Choose **Landscape**, **Actual size**, **Print on both sides**, and **Flip on short edge**. Check these settings even if your PDF reader sets them automatically.
2. Lay the sheet with the QR code on the left and the message on the right. Check that your phone can scan the code without redeeming the gift.
3. Fold the left half over the right. The book cover faces up, and the project credit appears on the back. The fold shadow in the preview doesn't print.
