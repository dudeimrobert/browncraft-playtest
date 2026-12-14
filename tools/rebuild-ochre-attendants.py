#!/usr/bin/env python3
"""Rebuild Ochre's Browncraft SVG character paintings and runtime alpha WebPs.

Dependencies: Inkscape CLI and Pillow (with WebP). From any directory:
    python tools/rebuild-ochre-attendants.py
The trim boxes are the existing cutout bounds, measured on the previous
in-game WebPs. The scaled, padded artwork keeps their billboard anchors.
"""
from io import BytesIO
from pathlib import Path
from random import Random
import re
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK = "#38271f"
PAPER = "#bd8a51"

# Repeat sections are actual drawn wax scratches, paper flecks and fibers.
# The shared cuts receive the paper; colored pieces get their own pigment.
def pattern(name, kind, seed):
    rng = Random(seed)
    side = 157
    art = []
    if kind == "paper":
        for x in range(4, side, 12):
            for y in range(-4, side, 28):
                tone = "#65422e" if x % 3 else "#9d6239"
                end = min(side+1, y+rng.uniform(13,26))
                art.append(f'<path d="M{x+rng.uniform(-.8,.8):.1f} {y}L{x+.7:.1f} {end:.1f}" '
                           f'fill="none" stroke="{tone}" stroke-width="{rng.uniform(.4,1.4):.1f}" stroke-opacity=".21"/>')
    for i in range(350 if kind == "wax" else 208):
        x, y = rng.uniform(-6, side), rng.uniform(-5, side)
        if kind == "wax":
            length = rng.uniform(1.1, 17.0) if i % 4 else rng.uniform(15, 33)
            dy = length * rng.uniform(-.65, -.28)
            color = rng.choice(["#241a16", "#352619", "#765440", "#f7d79b", "#e5c48a", "#fcf1c6", "#e8b578"])
            width = rng.uniform(.4, 1.85)
            alpha = rng.uniform(.14, .43)
        else:
            length = rng.uniform(.8, 6.5) if i % 11 else rng.uniform(6, 14)
            dy = length * rng.uniform(-.5, 1.1)
            color = rng.choice(["#4d3524", "#785037", "#39281c", "#fbd59b", "#fff1bf"])
            width = rng.uniform(.32, 1.65)
            alpha = rng.uniform(.09, .42)
        for dx, oy in ((0, 0), (-side, 0), (0, side), (-side, side)):
            w = x + dx
            h = y + oy
            if not (-length < w < side and -3 < h < side + abs(dy)):
                continue
            art.append(f'<path d="M{w:.1f} {h:.1f}l{length*.52:.1f} {dy*.28:.1f} '
                       f'{length*.48:.1f} {dy*.72:.1f}" stroke="{color}" '
                       f'fill="none" stroke-opacity="{alpha:.2f}" stroke-width="{width:.2f}"/>')
    return f'<pattern id="{name}" width="{side}" height="{side}" patternUnits="userSpaceOnUse">{"".join(art)}</pattern>'


def path(d, fill="none", width=0, color=INK, opacity=1):
    return (f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{width}" '
            f'opacity="{opacity}"/>')


def lines(d, width=4, color=INK, opacity=1):
    return path(d, width=width, color=color, opacity=opacity)


def pigment(d, fill, width=5, color=INK, opacity=1):
    return path(d, fill, opacity=opacity) + path(d, "url(#wax)", opacity=opacity) + (
        lines(d, width, color) if width else "")


def ellipse(x, y, rx, ry, fill, rotate=0):
    return (f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" '
            f'transform="rotate({rotate} {x} {y})"/>')


def scuffs(d, width=1.65):
    return lines(d, width, "#e7bc78", .62)


def eyes(a, b, p1, p2, spark1, spark2):
    return (
        pigment(a, "#ddac56", 6) + pigment(b, "#e3b767", 6) +
        ellipse(*p1, "#332822", -12) + ellipse(*p2, "#332822", 13) +
        ellipse(*spark1, "#efdca2", 0) + ellipse(*spark2, "#f0da95", 0)
    )


BRINDLE_CUT = ("M154 49 177 43 198 46 216 55 237 77 251 76 288 70 315 78 "
               "333 57 357 46 386 45 408 50 429 64 444 82 450 108 444 146 "
               "456 167 466 184 469 208 462 230 446 247 427 261 458 275 "
               "487 292 514 323 528 366 518 404 488 428 479 459 437 503 "
               "435 529 437 551 423 570 410 582 425 597 451 616 459 641 "
               "447 653 416 655 377 644 346 630 321 610 280 617 233 612 "
               "203 632 166 650 137 652 116 648 104 637 110 620 127 601 "
               "148 583 134 559 121 536 118 505 101 492 94 460 68 432 "
               "54 401 56 369 69 338 88 315 116 296 146 279 161 257 "
               "130 235 116 220 107 200 109 177 124 147 116 122 117 94 "
               "128 68 Z")
SMITH_CUT = ("M140 25 180 16 221 19 250 7 279 13 318 12 355 26 386 50 406 79 "
             "413 113 431 139 429 162 417 178 426 216 417 244 390 270 "
             "420 289 441 309 471 285 487 253 485 233 466 218 451 205 "
             "455 164 473 143 497 137 520 140 544 148 565 158 572 187 "
             "560 225 548 234 531 267 523 302 504 340 466 380 437 395 "
             "413 398 411 469 420 509 408 532 425 556 451 568 467 586 "
             "459 603 439 610 400 606 366 606 329 584 311 562 293 522 "
             "278 520 256 545 244 578 226 593 202 604 161 609 122 612 "
             "103 608 87 598 95 581 129 558 146 538 143 516 141 483 "
             "106 458 89 423 57 406 38 388 29 361 38 330 65 303 103 291 "
             "124 266 108 247 97 215 100 175 84 161 83 143 98 116 101 81 "
             "115 53 Z")


def backing(d):
    return (path(d, PAPER, 1.5, "#513726") +
            path(d, "url(#paper)") + '<g clip-path="url(#board)">' +
            lines(d, 14, "#74482d", .44) + lines(d, 6, "#4d3422", .75) +
            f'<path d="{d}" fill="none" stroke="#e8ae61" stroke-width="8" stroke-opacity=".68" transform="translate(3 -2)" stroke-dasharray="31 12 13 4 6 11 59 15"/>' +
            f'<path d="{d}" fill="none" stroke="#38261b" stroke-width="14" stroke-opacity=".36" transform="translate(-8 4)" stroke-dasharray="1 4 2 3 10 64 1 5 3 6 6 51 2 2 2 2 12 65"/>')


def brindle_base():
    return (
        # Board shows through hatching and around imperfect seams.
        pigment("M157 479 Q133 525 139 543L167 575 148 591 119 622 118 635 138 640 169 635 205 618 226 597 249 557 260 510 213 491Z", "#646b42") +
        pigment("M319 507 L322 562 344 598 374 622 412 638 434 641 446 635 430 623 402 599 392 584 416 568 426 546 411 520 389 484Z", "#687747") +
        lines("M134 624l18-13 20-8 m-5 28l10-11 16-6 m203 12l-20-15-15-3 m61 24l-18-12 m-264-87l21 7 32 2 m160-16l36 5 16-8", 4.2) +
        pigment("M171 271Q146 286 131 303L100 318 79 342 69 369 73 394 95 414 131 414 155 387 184 349 193 310Z", "#9c835e") +
        pigment("M389 265L419 276 450 290 480 309 501 338 514 369 506 393 478 415 448 420 425 389 400 346Z", "#b19263") +
        pigment("M173 280 L213 264 248 268 283 265 344 268 387 251 419 271 441 304 460 365 453 428 438 479 421 518 388 550 346 568 296 561 274 544 246 566 198 565 163 552 136 529 127 488 122 448 133 386 146 334Z", "#506b62", 8) +
        pigment("M162 301 L182 313 173 356 164 413 153 451 160 509 175 535 149 522 138 483 139 410Z", "#3b514b", 0) +
        pigment("M395 286 L420 308 443 363 430 447 438 390 393 311 343 304Z", "#738173", 0) +
        lines("M176 309L164 364 154 407 159 431 M150 457l3 59 19 22 M191 548l28 7 24-3 M422 313l17 29 6 31 m-32 123l-11 27-27 20 m-38 8l-24-6-20-13", 2.2, "#dccb92", .72) +
        lines("M277 312 286 353 296 387 302 433 298 483 275 541 m-8-189l12 29 7 33 0 45", 5.2) +
        pigment("M350 344 L394 333 404 349 398 383 370 395 346 379Z", "#415a52", 4.5) +
        lines("M349 349l27-8 20-3 m-38 39l14 12 23-10", 2.9, "#b6a780") +
        pigment("M135 368L116 364 97 365 79 376 68 392 78 410 98 422 118 417 142 403 153 390 Z", "#748450", 6.6) +
        lines("M82 387q14-8 34-7 m-23 17l25-8 m-10 18l21-8", 4.7) +
        pigment("M472 383L492 379 504 388 492 410 471 431 453 439 436 429 438 416 446 406Z", "#788454", 5.7) +
        lines("M451 421l20-4 11-9 m-22 19l13-4 15-12", 3.1) +
        # Frayed red neckerchief, knot hanging to the right of center.
        pigment("M157 233 L192 238 231 241 279 245 330 241 386 229 428 229 423 259 387 284 345 299 313 303 330 324 320 343 291 338 276 313 270 346 247 349 240 324 259 301 224 297 185 282 158 262Z", "#a55337", 6.2) +
        pigment("M273 286 L288 280 303 291 309 309 293 325 275 318 266 306Z", "#c3754c", 4) +
        lines("M181 259l42 16 25 5 m63-4l25-4 46-14 23-12 m-150 83l11-14 m40 13l15 8", 4.4, "#e1a36d") +
        lines("M197 281l31 9 16 2 m89-1l36-12 17-7 m-145 58l2 9 m5-1l1 7", 2.1, "#6c3828") +
        # Lopsided watchful head; yellow crayon overlaps across the mouthline.
        pigment("M171 59 Q196 50 213 67L235 90 261 85 294 80 321 87 Q346 57 373 56Q408 53 425 78 Q444 101 433 132L425 151 447 174 457 193 454 213 Q448 233 424 246 L394 260 345 270 307 276 253 277 194 269 158 253 132 231 123 207 124 184 139 153 129 114 Q128 76 171 59Z", "#75864d", 7, "#3b3825") +
        pigment("M132 200 Q173 216 201 212L241 206 276 212 316 219 356 204 409 199 447 188 448 211 424 235 390 251 346 259 304 263 251 265 201 262 168 249 141 227Z", "#a6a25f", 0) +
        pigment("M147 187Q149 169 173 159L190 165 173 180 152 193Z M368 163L399 153 420 158 430 170 410 176 385 174Z", "#909755", 0) +
        eyes("M177 76Q149 78 148 111 Q145 137 173 150 Q203 157 214 125Q224 100 201 82Z",
             "M372 72 Q350 78 346 108Q347 132 368 145 Q397 148 410 124Q423 103 409 85Q397 72 372 72Z",
             (190, 119, 11, 18), (378, 113, 12, 17), (187, 112, 3.8, 4.3), (373, 107, 4.5, 5.2)) +
        lines("M154 102Q176 97 198 106l11 8 M349 103l24-7 26 0 13 6", 4.5) +
        lines("M147 148l14 12 23 3 m187-14l22 1 19-13 m-190-48l18 9 36-7 m20 0l18 1 14-6", 3.1, "#b2ac60", .92) +
        pigment("M241 176l12-4 7 4-5 5-13-1Z M280 175l6-5 13 4-3 5-12 1Z", "#493329", 0) +
        lines("M139 211l17 7 Q210 237 267 239 L304 238 Q376 231 429 211l17-11", 6) +
        lines("M145 215Q186 232 218 233 m113 8q61-7 92-22 M132 221l7 4 m31 23l36 12 24 1 m98-1l42-8 17-6", 2.6, "#514733", .84) +
        scuffs("M182 243l13 5 12 1 m29 2l41 4 35-3 m53-11l26-5 m-234-39l9-5 19-5 m190-3l17-6 20-3 M153 81l20-12 15 1 m172 1l14-7 20 0") +
        lines("M162 194l10-5 10 0 m-28 8l6-3 m222-15l11-5 16-1 m-18 7l18-2", 2.7, "#ac633c", .8) +
        # Three vest buttons, patch stitches, and a readable iron-and-brass keyring.
        pigment("M291 370l7-3 7 5-2 9-9 2-5-5Z M298 410l6-3 7 6-3 10-11 1-3-7Z M299 457l7-2 8 5-4 8-12 1-4-5Z", "#cc9851", 2.9) +
        lines("M294 373l6 4m1 38l5 3m-6 43l6 3", 2.6) +
        lines("M349 460q18-16 26-1l-2 14-16 5-10-10 2-8m13 17l-4 34-12-1m12-10l-11-1m23-28l18 27-6 8-5-4m3-10l6-3", 8.0, "#4b3528") +
        lines("M349 460q18-16 26-1l-2 14-16 5-10-10 2-8m13 17l-4 34-12-1m12-10l-11-1m23-28l18 27-6 8-5-4m3-10l6-3", 4.5, "#d7a64d") +
        scuffs("M352 460l8-5 5 1 m-4 23l-2 12 m12-15l9 12") +
        lines("M202 459l26-6 11 21-8 18-23 1Z", 2.6, "#2e453c") +
        lines("M207 456l6 6m8-9l6 8m7 0l-3 7m6 5l-9 1m4 11l-9-4m-4 8l2-7m-11 4l2-6m-5-6l7-2", 2.9, "#c3a37b") +
        lines("M131 103l2-13 6-8 m-5 33l-2-7 m5 35l4 10 m-13 74l9 12 10 6 m27 16l16 7 22 4 m-42 28l-8 21-4 14 m-5 14l-8 15-2 15 m-11 65l2 12 m3 12l4 14 m19 40l12 3 15 3 m189-17l13-13 m31-63l4-11-2-12 m14-53l4 13 m-84-134l21-6 25-15 m-20-93l5-22-4-14 m-12-18l-13-8 m-62-13l-14 8 m-127-15l-14-5", 2.9, "#35271d", .79) +
        lines("M137 183l8-2 9-5 m-19 13l14-3 5-3 m-16 10l15-6 m230 3l12-3 10-5 m-20 14l17-6","2.1","#ac633c",.63)
    )


def smith_base():
    return (
        # Heavy boots, leggings and pipe-handled hammer.
        pigment("M164 480L215 479 255 496 253 535 237 558 224 580 193 590 160 596 122 598 102 594 118 581 145 568 161 548 157 519Z", "#57523a", 7) +
        pigment("M295 482 L366 477 399 505 395 529 406 557 428 570 449 581 454 593 432 599 399 594 368 595 334 572 316 546Z", "#5f553d", 7) +
        pigment("M140 569L155 564 178 570 201 566 219 575 215 584 189 593 140 596 107 594 115 583Z", "#564338", 4.6) +
        pigment("M351 564L382 562 416 577 438 574 450 587 445 596 413 598 367 587 354 577Z", "#5d4838", 4.6) +
        lines("M116 589l44-2 20-5 15 0 m176-4l25 8 28 3 18-3 M173 559l22-6 19 2 m160 3l18 4 13 6", 4.2) +
        pigment("M122 275L148 259 171 264 198 289 190 345 168 378 150 426 123 441 96 426 83 401 72 395 49 367 55 344 85 317 110 304Z", "#6d7c42", 6.5) +
        pigment("M387 262 L421 276 443 307 471 291 490 258 497 222 516 218 531 233 519 269 513 301 493 335 469 359 442 372 422 360 399 328 379 311Z", "#788644", 7) +
        lines("M396 283l20 12 16 28 12 7 m9-16l21-11 17-27 m19-13l-11 34-9 12 m-388 14l-25 16-6 15 m17 22l9 11 18 5 m24-10l-13 13-6 18", 3.75, "#4e5938") +
        pigment("M133 278L175 258 213 253 254 261 290 255 325 252 366 256 392 267 403 289 404 326 410 385 405 442 418 480 409 516 365 536 316 533 274 523 232 540 195 529 153 515 144 487 129 454 136 417 122 377 122 318Z", "#554b3b", 7) +
        # Big battered apron on overlapping wax, not a realistic leather shader.
        pigment("M196 278L229 303 265 317 298 314 324 294 353 264 369 278 368 312 352 345 361 376 374 399 394 447 403 495 384 516 339 522 296 514 267 503 232 514 198 510 173 502 159 481 166 438 178 403 190 365 178 341 174 310Z", "#925b39", 7.2) +
        pigment("M199 341L212 355 203 399 185 445 182 473 192 494 179 488 175 459 183 411Z M345 355L350 384 366 423 375 460 383 492 362 497 350 461 347 418 331 386Z", "#ad7047", 0) +
        pigment("M197 427L230 417 273 422 314 416 349 424 354 458 343 485 319 499 274 496 235 492 203 483 195 460Z", "#74452f", 6) +
        lines("M204 431l36-7 44 3 31-4 30 4 m-123 49l16 9 30 6 m37-2l21-1 13-8", 2.6, "#d69a61", .9) +
        lines("M204 432l5 8 m18-11l3 8 m16-12l1 7 m15-7l1 9 m21-8l-1 8 m18-10l2 9 m20-8l-1 7 m17-3l-5 6 m12 5l-7 3 m9 5l-6 0 m6 9l-7-1 m-2 11l-7-4 m3 9l-7-4 m-3 10l-6-6 m-117-38l6 2 m-6 7l8 1 m-5 7l7-1 m-4 8l7-5 m-2 11l8-5", 2.9, "#c7976a", .95) +
        pigment("M176 270L192 262 218 300 231 333 213 356 194 348 193 326 181 308 166 298Z M346 261L366 257 377 276 362 301 342 351 321 353 316 333 329 293Z", "#6a4936", 5.8) +
        pigment("M209 329l10-2 3 5-4 9-8 2-4-7Z M337 329l8-2 4 6-6 10-7-1-3-6Z", "#c2995b", 3.9) +
        lines("M184 280l8 13 4 9 m157-27l-13 28-5 12", 3, "#c48b62") +
        # Chalk anvil stamp; soot, repair stitches and a huge scuffed belt button.
        lines("M232 445l21 2 16-6 22 2-7 6-9 3-5 8 9 9-23-1 7-10-1-4-15-3Z", 3.8, "#cc9563", .76) +
        lines("M306 453l11-12 14 10-5 19-11 10-14-9Z", 3.5, "#4b362a") +
        lines("M307 452l6 4 m8-10l-3 7 m9 3l-7 1 m5 8l-8-2 m2 11l-6-6 m-9 2l5-6", 2.8, "#c59160", .8) +
        pigment("M153 474L193 481 234 476 267 470 300 470 347 480 386 478 402 475 409 491 392 499 349 499 312 490 276 486 236 498 194 503 154 497Z", "#4b3a2c", 4.8) +
        pigment("M243 474L270 468 289 475 287 491 266 498 243 492Z M252 479L251 486 266 489 279 485 280 479 268 476Z", "#c49856", 3) +
        # Left hand rests on waist, right clumsy mitt closes around handle.
        pigment("M132 370L150 370 167 380 171 389 163 399 148 398 138 407 120 410 102 402 105 391 116 380Z", "#869350", 5.6) +
        lines("M113 393l13-4 13 2 m7-14l-8 7 m-13 18l16-2 8-8", 3.6) +
        pigment("M486 302L496 305 503 291 528 213 524 189 514 193 486 278 482 297Z", "#75513a", 5.6) +
        lines("M494 293l5-16 11-24 m3-20l9-30", 2.9, "#c29562") +
        pigment("M486 227L500 215 515 214 527 223 525 238 517 254 503 260 485 251 481 239Z", "#6d8048", 5.7) +
        lines("M487 223l20 4 13 4 m-34 6l19 4 13 2 m-23 6l15 3", 3.15) +
        pigment("M463 169L477 151 502 149 524 154 550 161 562 171 560 197 550 214 530 214 509 206 483 210 463 202Z", "#4e4b42", 7) +
        pigment("M469 171L481 158 503 156 525 163 547 166 556 171 550 177 517 177 490 170Z", "#797264", 2.2) +
        pigment("M530 176l21-4 10 1-2 21-8 17-22 1Z", "#5a5b51", 4) +
        lines("M470 175l-1 21 16 3 m23-17l13 0-1 17 m16-6l16-10 m-17 16l11-1", 3, "#b0a183", .76) +
        # Brownwell frog face; high crooked eyes and deliberately messy black line.
        pigment("M120 137L151 119 188 118 216 127 251 123 286 117 315 127 344 113 373 124 404 152 407 176 417 207 406 231 390 248 362 262 323 277 271 283 218 277 174 264 141 247 119 224 110 197 113 164Z", "#7d884c", 8.2, "#38291f") +
        pigment("M120 205Q157 217 176 212L208 215 237 208 267 209 303 217 337 210 369 205 405 199 405 225 388 242 356 256 321 268 279 271 237 268 195 263 155 248 134 230Z", "#ad9c52", 0) +
        eyes("M164 154Q141 166 146 193Q152 217 173 215Q199 211 202 187Q204 162 182 155Z",
             "M344 150Q323 156 324 182Q320 205 345 213Q365 214 377 197Q388 178 374 157Q366 148 344 150Z",
             (174, 185, 11, 15), (349, 184, 11, 16), (171, 178, 4.9, 5.0), (351, 178, 4.5, 4.7)) +
        lines("M146 168l17-8 22 0 14 8 m124-1l16-10 22 1 18 11 M133 215l13 8 m226-1l18-6", 5.7) +
        lines("M141 226l31 11 28 7 40 4 34 0 47-6 36-11 29-9", 6.6) +
        lines("M177 244l30 9 30 4 m50-1l20-2 27-6 M222 221l9-4 11 1 m43-3l9-3 8 2", 3.45, "#65492c") +
        lines("M150 225l20 6 20 5 m143 8l24-8 16-8", 2.7, "#c1a66a") +
        lines("M148 215l14 4 m-6 1l16 4 m182-6l11-4 14 1", 3.2, "#9b5335") +
        # Warped canvas work cap, worn canvas patch and uneven seam.
        pigment("M108 129L111 98 118 75 139 52 171 33 194 31 223 35 249 20 279 26 310 25 342 36 375 57 389 77 402 112 406 134 389 142 351 137 317 134 280 139 241 135 197 139 164 136 130 141Z", "#776047", 8) +
        pigment("M129 107L138 80 161 57 188 46 213 50 202 65 180 72 164 90 155 110Z M249 35L277 42 299 36 321 48 334 56 306 51 282 58 252 54 232 58Z", "#967254", 0) +
        pigment("M111 125L135 113 168 117 195 113 234 117 266 112 300 114 334 109 367 115 393 114 416 133 417 151 405 160 372 155 341 153 303 155 272 151 231 157 196 155 158 158 125 156 99 150Z", "#634b39", 7) +
        lines("M108 139l24-11 28 1 29-4 35 3 32-3 42 2 35-7 35 8 23-1 17 9 m-284 15l29-3 42 0 m151-3l28 3 14-2", 4.2, "#ac7d53") +
        lines("M148 115l17-28 25-17 21-17 m-53 57l14-20 21-14 22-19 M324 48l24 16 15 23 9 24 m-63-61l26 19 14 21", 3.45, "#482f21", .87) +
        lines("M228 102l20-8 22 2 22-2 26 6 m-88 4l13-5 m69 4l15 3", 3.45, "#4b3a30", .84) +
        pigment("M274 62l21 5 11 16-8 13-25 0-9-15Z", "#986547", 3.2) +
        lines("M276 68l5 6m6-5l1 7m9 1l-4 6m5 4l-6 3m-12 2l2-5m-9 0l5-4m-6-5l4 1", 2.1, "#deab73") +
        lines("M110 134l9-7 13-3 m-17-19l5-13 7-10 m3-10l14-11 15-7 m11-11l14-6 10 1 m172 15l13 10 12 16 m5 19l7 15 m-2 43l4 13 m-291 33l4 14 6 11 m14 15l9 6 m146 22l20-1 15-6 m11 0l16-6 m21-10l14-10 9-13 m-242 96l-5 14 0 23 m43 11l-2 14-10 14 m-14 29l-6 21 m185-41l7 17 5 21 m-13 51l-11 6-13 0 m-123 12l-21 0-10-5 m-69-159l-17 13-15 14 m436-177l-2 14 5 10", 3.1,"#33261c",.81) +
        lines("M160 219l18 5 9-2 m-12-2l21 3 m148-6l12-4 13-1 m-10 5l9-1 m-228-37l9-5 11-1 m206 37l9-3 8-7", 2.4,"#6b392a",.69)
    )


def grit(seed, w, h):
    rng = Random(seed)
    flecks = []
    for i in range(780):
        x, y = rng.uniform(55, w-28), rng.uniform(28,h-27)
        span = rng.uniform(.55, 3.7) if i % 9 else rng.uniform(4.0, 11.0)
        dy = rng.uniform(-.9, .35)*span
        color = rng.choice(("#33251b", "#45301f", "#e1b77c", "#f0cc93", "#392a20"))
        flecks.append(lines(f"M{x:.1f} {y:.1f}l{span:.1f} {dy:.1f}", round(rng.uniform(.45, 1.43),2), color, round(rng.uniform(.11, .37),2)))
    return "".join(flecks)


def svg(w,h,title,desc,d,base,seed,transform=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
            f'<title>{title}</title><desc>{desc}</desc>\n'
            f'<defs><clipPath id="board"><path d="{d}"/></clipPath>'
            f'{pattern("paper","paper",seed)}{pattern("wax","wax",seed+17)}</defs>\n'
            f'<g stroke-linecap="round" stroke-linejoin="round"{transform}>{backing(d)}'
            f'{base}{grit(seed+88,w,h)}</g></g></svg>\n')


def render(src, w, h):
    with TemporaryDirectory() as directory:
        path = Path(directory, "cutout.svg")
        out = Path(directory, "cutout.png")
        path.write_text(src, encoding="utf-8")
        subprocess.run(["inkscape", str(path), f"--export-filename={out}",
                        f"--export-width={2*w}", f"--export-height={2*h}"], check=True, capture_output=True)
        return Image.open(BytesIO(out.read_bytes())).convert("RGBA")


def rebuild(stem, w, h, title, desc, d, base, seed, target):
    raw = svg(w,h,title,desc,d,base,seed)
    art = render(raw,w,h)
    lx,ly,rx,ry = (v/2 for v in art.getchannel("A").getbbox())
    x0,y0,x1,y1 = target
    sx,sy = (x1-x0)/(rx-lx), (y1-y0)/(ry-ly)
    # SVG and runtime WebP always come from the same artwork and view.
    transform = f' transform="translate({x0-sx*lx:.5f} {y0-sy*ly:.5f}) scale({sx:.6f} {sy:.6f})"'
    source = svg(w,h,title,desc,d,base,seed,transform)
    art = render(source,w,h).resize((w,h),Image.Resampling.LANCZOS)
    # Antialiasing is retained; crop only the support of the retired silhouette bounds.
    result = Image.new("RGBA",(w,h))
    result.paste(art.crop(target),(x0,y0))
    assert result.getchannel("A").getbbox() == target, result.getchannel("A").getbbox()
    root = ROOT/stem
    # Validate the packaged art before replacing source or runtime assets.
    for q in (91,88,86,84,82,80):
        packed = BytesIO()
        result.save(packed,"WEBP",quality=q,method=6)
        if len(packed.getvalue()) < 95_000:
            break
    assert len(packed.getvalue()) < 95_000
    saved = Image.open(packed).convert("RGBA")
    assert saved.size == (w,h) and saved.getchannel("A").getbbox() == target
    root.with_suffix(".svg").write_text(re.sub(r"/>(?=<)", "/>\n", source),encoding="utf-8")
    root.with_suffix(".webp").write_bytes(packed.getvalue())
    print(f"{root.relative_to(ROOT)}: {w}x{h}; trim {target}; {len(packed.getvalue()):,} B (WebP q{q})")


if __name__ == "__main__":
    rebuild("assets/gullet/brindle-innkeeper",560,680,"Brindle, Lantern Hold innkeeper",
            "Ochre's original crooked crayon cutout on brown corrugated cardboard.",
            BRINDLE_CUT,brindle_base(),431,(54,47,524,657))
    rebuild("assets/ajol/blacksmith-cutout",584,620,"A’jol blacksmith",
            "Ochre’s original soot-waxed crayon cutout on hand-cut corrugated cardboard.",
            SMITH_CUT,smith_base(),732,(30,9,571,611))
